import { defineStore } from 'pinia';
import api from 'src/api/index';
import {
  getPendingOps, removePendingOp, getPendingCount
} from 'src/services/syncQueue';
import { useSettingsStore } from './settingsStore';
import { useTransactionsStore } from './transactionsStore';
import { useAccountsStore } from './accountsStore';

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
      const count = await getPendingCount();
      this.pendingOpsCount = count;
    },

    async flushPendingOps() {
      const ops = await getPendingOps();
      if (ops.length === 0) return;

      this.isSyncing = true;
      let flushed = 0;
      try {
        /* eslint-disable no-restricted-syntax, no-await-in-loop */
        for (const op of ops) {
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

      if (flushed > 0) {
        await useAccountsStore().getAccounts(true);
        useTransactionsStore().fetchTransactionNames().catch(() => { /* best-effort */ });
        useSettingsStore().fetchSettings().catch(() => { /* best-effort */ });
        this.recordSync();
      }

      const remaining = await getPendingCount();
      this.pendingOpsCount = remaining;
    }
  },
});
