import api from '@/api'

const store = {
  state: {
    token: ''
  },
  mutations: {},
  actions: {
    getToken({state}) {
      return state.token
    },

    login({state, commit}, {email, password}) {
      return null
    }
  },
  getters: {},
}

export default store
