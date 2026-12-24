import { defineStore } from 'pinia';

import api from 'src/api/index';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';
import { cacheBelongsTo, readOwnedCache, writeOwnedCache } from 'src/services/ownedCache';
import { sessionScope } from 'src/services/session';
import { TransactionName } from 'src/types/models';
import { useSyncStore } from './syncStore';
import { useAuthStore } from './authStore';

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
      const scope = sessionScope(useAuthStore().sessionUserId);
      // Try IndexedDB first
      const localNames = await readOwnedCache(scope, ['transactionNames'], () => db.transactionNames.toArray(), []);
      if (!scope.live()) return [];
      if (localNames.length > 0) {
        this.transactionNames = localNames;
        return localNames;
      }

      // Fallback: Storage, for the cache's owner only
      if (!Storage.has('transactionNames') || !(await cacheBelongsTo(scope.owner))) {
        return [];
      }
      if (!scope.live()) return [];

      const data = Storage.getJSON('transactionNames') as TransactionName[];
      this.transactionNames = data;
      return data;
    },

    async fetchTransactionNames() {
      const syncStore = useSyncStore();
      const scope = sessionScope(useAuthStore().sessionUserId);
      if (!syncStore.isOnline) {
        // Offline: load from IndexedDB instead
        const localNames = await readOwnedCache(scope, ['transactionNames'], () => db.transactionNames.toArray(), []);
        if (!scope.live()) return [];
        if (localNames.length > 0) {
          this.transactionNames = localNames;
        }
        return localNames;
      }
      const { data } = await api.get('/transaction-names');
      // Persist to IndexedDB, only into the cache of the user who asked
      await writeOwnedCache(scope, ['transactionNames'], () => db.transactionNames.bulkPut(data));
      if (!scope.live()) return [];
      this.transactionNames = data as TransactionName[];
      return data;
    }
  }
})
