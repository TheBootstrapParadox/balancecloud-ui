import { defineStore } from 'pinia';

import api from 'src/api/index';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';
import { cacheBelongsTo, readOwnedCache, writeOwnedCache } from 'src/services/ownedCache';
import { TransactionName } from 'src/types/models';
import { useSyncStore } from './syncStore';
import { useAuthStore, currentSessionEpoch } from './authStore';

interface TransactionsState {
  transactionNames: TransactionName[];
}

export const useTransactionsStore = defineStore('transactions', {
  state: (): TransactionsState => ({
    transactionNames: []
  }),
  actions: {
    initialize() {
      this.getTransactionNamesFromStorage();
    },

    async getTransactionNamesFromStorage() {
      const epoch = currentSessionEpoch();
      const owner = useAuthStore().sessionUserId;
      // Try IndexedDB first
      const localNames = await readOwnedCache(owner, ['transactionNames'], () => db.transactionNames.toArray(), []);
      if (epoch !== currentSessionEpoch()) return [];
      if (localNames.length > 0) {
        this.transactionNames = localNames;
        return localNames;
      }

      // Fallback: Storage, for the cache's owner only
      if (!Storage.has('transactionNames') || !(await cacheBelongsTo(owner))) {
        return [];
      }

      const data = Storage.getJSON('transactionNames') as TransactionName[];
      this.transactionNames = data;
      return data;
    },

    async fetchTransactionNames() {
      const syncStore = useSyncStore();
      const epoch = currentSessionEpoch();
      const owner = useAuthStore().sessionUserId;
      if (!syncStore.isOnline) {
        // Offline: load from IndexedDB instead
        const localNames = await readOwnedCache(owner, ['transactionNames'], () => db.transactionNames.toArray(), []);
        if (epoch !== currentSessionEpoch()) return [];
        if (localNames.length > 0) {
          this.transactionNames = localNames;
        }
        return localNames;
      }
      const { data } = await api.get('/transaction-names');
      // Persist to IndexedDB, only into the cache of the user who asked
      await writeOwnedCache(owner, ['transactionNames'], () => db.transactionNames.bulkPut(data));
      this.transactionNames = data as TransactionName[];
      return data;
    }
  }
})
