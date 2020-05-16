import api from '@/api'

const store = {
  state: {
    lastUpdate: new Date('1970-01-01'),
    accounts: [],
    transactions:[],
  },
  mutations: {
    SAVE_ACCOUNTS(state, list) {
      state.accounts = list
    },

    SAVE_ACCOUNT(state, account) {
      let updatedAccounts = [...state.accounts.filter(i => item.id != account.id), account]
      state.accounts = updatedAccounts
    },

    SAVE_TRANSACTIONS(state, { accountId, transactions }) {
      let stateTransactions = state.transactions.filter(i => accountId == accountId)[0]
      if (!stateTransactions) {
        stateTransactions = { accountId,transactions }
        state.transactions.push(stateTransactions)
        return
      } else {
        transactions.forEach((item,idx) => {
          let existingTransaction = stateTransactions.transactions.filter(i => i.id == item.id)[0]
          if (existingTransaction) {
            stateTransactions.transactions[idx] = item
          } else {
            stateTransactions.transactions.push(item)
          }
        })
      }
    },

    LAST_ACCOUNT_UPDATE(state) {
      state.lastUpdate = new Date
    }
  },
  actions: {
    async getAccounts({ commit, state }, forceUpdate) {
      if ( !!forceUpdate || ((new Date - state.lastUpdate) / 1000 > 5 * 60) ) {
        const response = await api.getAccounts({
          with: [
            'balance',
            'accountType'
          ]
        })
        const accounts = response.data
        accounts.forEach((account) => {
          if (!account.balance) {
            account.balance = {
              amount: 0
            }
          }
        })
        commit('SAVE_ACCOUNTS', accounts)
        commit('LAST_ACCOUNT_UPDATE')
      }
      return state.accounts
    },

    async getAccountTransactions({ commit, state }, { accountId, params }) {
      const response = await api.getAccountTransactions(accountId, params)
      const transactions = response.data
      commit('SAVE_TRANSACTIONS', { accountId, transactions })
      commit('LAST_ACCOUNT_UPDATE')
      return { accountId, transactions }
    }
  },
  getters: {
    accounts:(state) => state.accounts,
    transactions:(state) => (accountId) => state.transactions.filter(i => i.accountId == accountId)[0],
  },
}

export default store
