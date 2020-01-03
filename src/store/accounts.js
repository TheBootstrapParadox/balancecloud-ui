import api from '@/api'

const store = {
  state: {
    lastUpdate: new Date('1970-01-01'),
    accounts: [],
  },
  mutations: {
    SAVE_ACCOUNTS(state, list) {
      state.accounts = list
    },

    LAST_ACCOUNT_UPDATE(state) {
      state.lastUpdate = new Date
    }
  },
  actions: {
    async getAccounts({ commit, state }, forceUpdate) {
      if ( !!forceUpdate || ((new Date - state.lastUpdate) / 1000 > 5 * 60) ) {
        const response = await api.get('/accounts?with=balance')
        const accounts = response.data
        commit('SAVE_ACCOUNTS', accounts)
        commit('LAST_ACCOUNT_UPDATE')
      }
      return state.accounts
    },
  },
  getters: {},
}

export default store
