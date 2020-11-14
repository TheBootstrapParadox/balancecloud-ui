import Storage from '@/utils/storage'

const store = {
  state: {
    cacheItems: {}
  },
  mutations: {
    STORE_API_REQUEST(state, {page, data}) {
      state.cacheItems[page] = data
    }
  },
  actions: {
    storeApiRequest({commit}, data) {
      commit('STORE_API_REQUEST', data)
    },

    getApiRequest({state}, name) {
      return state[name];
    }
  },
  getters: {
    cache:(state) => state.cacheItems
  },
}

export default store
