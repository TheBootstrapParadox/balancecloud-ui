import { defineStore } from 'pinia';
import api from 'src/api/index';
import {
  getPendingOps, removePendingOp, getPendingCount, signedInUserId
} from 'src/services/syncQueue';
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
}

export const useSyncStore = defineStore('sync', {
  state: (): SyncState => ({
    isSyncing: false,
    lastSync: null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    pendingOpsCount: 0,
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
      const count = await getPendingCount(signedInUserId());
      this.pendingOpsCount = count;
    },

    async flushPendingOps() {
      await exclusive(() => this.sendPendingOps());
    },

    // Sends the signed-in user's changes only, with that user's session.
    async sendPendingOps() {
      const owner = signedInUserId();
      if (!owner) {
        this.pendingOpsCount = 0;
        return;
      }
      const ops = await getPendingOps(owner);
      if (ops.length === 0) {
        this.pendingOpsCount = 0;
        return;
      }

      this.isSyncing = true;
      let flushed = 0;
      try {
        /* eslint-disable no-restricted-syntax, no-await-in-loop */
        for (const op of ops) {
          // Another user may have signed in while the earlier changes were sent.
          if (signedInUserId() !== owner) break;
          try {
            switch (op.method) {
              case 'POST': await api.post(op.url, op.body); break;
              case 'PUT': await api.put(op.url, op.body); break;
              case 'DELETE': await api.delete(op.url); break;
              default: break;
            }
            await removePendingOp(op.id);
            flushed++;
          } catch {
            break; // stop on first failure to preserve ordering
          }
        }
        /* eslint-enable no-restricted-syntax, no-await-in-loop */
      } finally {
        this.isSyncing = false;
      }

      if (flushed > 0 && signedInUserId() === owner) {
        await useAccountsStore().getAccounts(true);
        useTransactionsStore().fetchTransactionNames().catch(() => { /* best-effort */ });
        useSettingsStore().fetchSettings().catch(() => { /* best-effort */ });
        this.recordSync();
      }

      this.pendingOpsCount = await getPendingCount(signedInUserId());
    }
  },
});
