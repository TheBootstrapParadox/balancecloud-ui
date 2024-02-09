import type { Module } from 'vuex';
import type { CacheState } from 'src/store/interfaces';

const store: Module<CacheState, unknown> = {
  state: (): CacheState => ({
    transactionsList: []
  }),
  mutations: {
    ADD_TRANSACTION(state, transaction) {
      const { id } = transaction;
      const stateTransaction = state.transactionsList.find((t) => t.id === id);
      if (stateTransaction) {
        Object.assign(stateTransaction, transaction);
      } else {
        state.transactionsList.push(transaction);
      }
    },

    REMOVE_TRANSACTION(state, transaction) {
      const id = typeof transaction === 'object' ? transaction.id : transaction;
      state.transactionsList = state.transactionsList.filter((t) => t.id !== id);
    }
  },
  actions: {
    storeTransaction({ commit }, transaction) {
      commit('ADD_TRANSACTION', transaction);
    },

    removeTransaction({ commit }, transaction) {
      commit('REMOVE_TRANSACTION', transaction);
    }
  },
  getters: {
    transaction: () => (state: CacheState, id: string) => state.transactionsList.find((t) => t.id === id)
  }
};

export default store;
