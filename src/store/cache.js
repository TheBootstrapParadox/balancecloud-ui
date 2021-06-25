import { SessionStorage } from 'quasar'

const store = {
  state: {
    transactionsList: []
  },
  mutations: {
    ADD_TRANSACTION(state, transaction) {
      const id = transaction.id
      const stateTransaction = state.transactionsList.find(t => t.id === id)
      if (stateTransaction) {
        Object.assign(stateTransaction,transaction)
      } else {
        state.transactionsList.push(transaction)
      }
    },

    REMOVE_TRANSACTION(state, transaction) {
      let id = typeof transaction == 'object' ? transaction.id : transaction
      state.transactionsList = state.transactionsList.filter(t => t.id !== id)
    }
  },
  actions: {
    storeTransaction({ commit }, transaction) {
      commit('ADD_TRANSACTION', transaction)
    },

    removeTransaction({ commit }, transaction) {
      commit('REMOVE_TRANSACTION', transaction)
    }
  },
  getters: {
  transaction:(state) => (state, id) => state.transactionsListList.find(t => t.id == id)
  },
}

export default store
