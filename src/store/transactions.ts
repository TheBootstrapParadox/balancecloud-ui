import type { Module } from 'vuex';

import api from 'src/api/index';
import type { TransactionsState } from 'src/store/interfaces';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';

const store: Module<TransactionsState, unknown> = {
  state: (): TransactionsState => ({
    transactionNames: []
  }),
  mutations: {
    SAVE_TRANSACTION_NAMES(state, items) {
      // localStorage persistence removed: IndexedDB is now the primary store (see fetchTransactionNames)
      state.transactionNames = items;
    }
  },
  actions: {
    initialize({ dispatch }) {
      dispatch('getTransactionNamesFromStorage');
    },

    async getTransactionNamesFromStorage({ commit }) {
      // Try IndexedDB first (local-first)
      const localNames = await db.transactionNames.toArray();
      if (localNames.length > 0) {
        commit('SAVE_TRANSACTION_NAMES', localNames);
        return localNames;
      }

      // Fall back to localStorage for existing users during migration
      if (!Storage.has('transactionNames')) {
        return [];
      }
      const data = Storage.getJSON('transactionNames');
      commit('SAVE_TRANSACTION_NAMES', data);
      return data;
    },

    async fetchTransactionNames({ commit, getters }) {
      if (!getters.isOnline) {
        // Offline: load from IndexedDB instead
        const localNames = await db.transactionNames.toArray();
        if (localNames.length > 0) {
          commit('SAVE_TRANSACTION_NAMES', localNames);
        }
        return localNames;
      }
      const { data } = await api.get('/transaction-names');
      // Persist to IndexedDB
      await db.transactionNames.bulkPut(data);
      commit('SAVE_TRANSACTION_NAMES', data);
      return data;
    }
  },
  getters: {
    transactionNames: (state) => state.transactionNames
  }
};

export default store;
