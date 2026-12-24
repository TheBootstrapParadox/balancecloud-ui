import { defineStore } from 'pinia';
import { currentSessionEpoch } from 'src/services/session';
import type { PendingOperation } from 'src/services/localDb';
import api from 'src/api/index';
import {
  getPendingOps, removePendingOp, getPendingCount, isTemporaryFailure, markRefused, clearRefused, recordKey, refusalStatus
} from 'src/services/syncQueue';
import { useAuthStore } from './authStore';
import { useSettingsStore } from './settingsStore';
import { useTransactionsStore } from './transactionsStore';
import { useAccountsStore } from './accountsStore';

const SYNC_LOCK = 'balancecloud-sync';

// One send at a time: within this tab, and across tabs where the Web Locks API exists.
let syncChain: Promise<unknown> = Promise.resolve();
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = () => (typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request(SYNC_LOCK, task)
    : task());
  const next = syncChain.then(run);
  syncChain = next.catch(() => {});
  return next;
}

interface SyncState {
  isSyncing: boolean;
  lastSync: Date | null;
  isOnline: boolean;
  pendingOpsCount: number;
  stuckOpsCount: number;
  stuckOps: PendingOperation[];
}

export const useSyncStore = defineStore('sync', {
  state: (): SyncState => ({
    isSyncing: false,
    lastSync: null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    pendingOpsCount: 0,
    stuckOpsCount: 0,
    stuckOps: [],
  }),
  actions: {
    setSyncingState(value: boolean) {
      this.isSyncing = value;
    },
    recordSync() {
      this.lastSync = new Date;
    },
    setOnlineState(value: boolean) {
      this.isOnline = value;
    },
    async updatePendingOpsCount() {
      const owner = useAuthStore().sessionUserId ?? undefined;
      const ops = owner ? await getPendingOps(owner) : [];
      this.pendingOpsCount = ops.length;
      this.stuckOps = ops.filter((op) => op.refused);
      this.stuckOpsCount = this.stuckOps.length;
    },

    async flushPendingOps() {
      await exclusive(() => this.sendPendingOps());
    },

    // Retry the changes the server refused: clear their marks and send them again.
    async retryStuckOps() {
      const owner = useAuthStore().sessionUserId ?? undefined;
      if (!owner) return;
      await clearRefused(owner);
      await this.flushPendingOps();
    },

    // Deletes one change the user has chosen to drop. Changes that depended on it may now be sent.
    async deleteStuckOp(id: string) {
      await removePendingOp(id);
      await this.updatePendingOpsCount();
    },

    // Sends the signed-in user's changes only, with that user's session. Stops on a temporary
    // failure or when the session changes. A change the server refuses is marked and kept, and
    // the later changes for the same record wait with it.
    async sendPendingOps() {
      const auth = useAuthStore();
      const owner = auth.sessionUserId ?? undefined;
      if (!owner) {
        this.pendingOpsCount = 0;
        this.stuckOpsCount = 0;
        this.stuckOps = [];
        return;
      }
      const epoch = currentSessionEpoch();
      const sessionIsCurrent = () => auth.sessionUserId === owner
        && currentSessionEpoch() === epoch;
      const ops = await getPendingOps(owner);
      if (ops.length === 0) {
        await this.updatePendingOpsCount();
        return;
      }

      const held = new Set(ops.filter((op) => op.refused).map(recordKey));
      this.isSyncing = true;
      let flushed = 0;
      try {
        /* eslint-disable no-restricted-syntax, no-await-in-loop */
        for (const op of ops) {
          if (op.ownerId !== owner || !sessionIsCurrent()) break;
          const key = recordKey(op);
          if (held.has(key)) continue;
          try {
            switch (op.method) {
              case 'POST': await api.post(op.url, op.body); break;
              case 'PUT': await api.put(op.url, op.body); break;
              case 'DELETE': await api.delete(op.url); break;
              default: break;
            }
            await removePendingOp(op.id);
            flushed++;
          } catch (error) {
            if (isTemporaryFailure(error)) break; // retry later, in the same order
            await markRefused(op.id, refusalStatus(error) ?? 0);
            held.add(key);
          }
        }
        /* eslint-enable no-restricted-syntax, no-await-in-loop */
      } finally {
        this.isSyncing = false;
      }

      if (flushed > 0 && sessionIsCurrent()) {
        await useAccountsStore().getAccounts(true);
        useTransactionsStore().fetchTransactionNames().catch(() => { /* best-effort */ });
        useSettingsStore().fetchSettings().catch(() => { /* best-effort */ });
        this.recordSync();
      }

      await this.updatePendingOpsCount();
    }
  },
});
