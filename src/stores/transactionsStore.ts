import { defineStore } from 'pinia';

import api from 'src/api/index';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';
import { TransactionName } from 'src/types/models';
import { useSyncStore } from './syncStore';
import { currentSessionEpoch } from './authStore';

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
      // Try IndexedDB first
      const localNames = await db.transactionNames.toArray();
      if (epoch !== currentSessionEpoch()) return [];
      if (localNames.length > 0) {
        this.transactionNames = localNames;
        return localNames;
      }

      // Fallback: Storage
      if (!Storage.has('transactionNames')) {
        return [];
      }

      const data = Storage.getJSON('transactionNames') as TransactionName[];
      this.transactionNames = data;
      return data;
    },

    async fetchTransactionNames() {
      const syncStore = useSyncStore();
      if (!syncStore.isOnline) {
        // Offline: load from IndexedDB instead
        const epoch = currentSessionEpoch();
        const localNames = await db.transactionNames.toArray();
        if (epoch !== currentSessionEpoch()) return [];
        if (localNames.length > 0) {
          this.transactionNames = localNames;
        }
        return localNames;
      }
      const { data } = await api.get('/transaction-names');
      // Persist to IndexedDB
      await db.transactionNames.bulkPut(data);
      this.transactionNames = data as TransactionName[];
      return data;
    }
  }
})
