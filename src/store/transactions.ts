import type { Module } from 'vuex';

import api from 'src/api/index';
import type { TransactionsState } from 'src/store/interfaces';
import Storage from 'src/utils/storage';

const store: Module<TransactionsState, unknown> = {
  state: (): TransactionsState => ({
    transactionNames: []
  }),
  mutations: {
    SAVE_TRANSACTION_NAMES(state, items) {
      Storage.setJSON('transactionNames', items);
      state.transactionNames = items;
    }
  },
  actions: {
    initialize({ dispatch }) {
      dispatch('getTransactionNamesFromStorage');
    },

    getTransactionNamesFromStorage({ commit }) {
      if (!Storage.has('transactionNames')) {
        return [];
      }
      const data = Storage.getJSON('transactionNames');
      commit('SAVE_TRANSACTION_NAMES', data);
      return data;
    },

    async fetchTransactionNames({ commit }) {
      const { data } = await api.get('/transaction-names');
      commit('SAVE_TRANSACTION_NAMES', data);
      return data;
    }
  },
  getters: {
    transactionNames: (state) => state.transactionNames
  }
};

export default store;
