import api from '@/api'
import Storage from '@/utils/storage'

const store = {
  state: {
    token: null,
    user: null,
  },
  mutations: {
    SAVE_TOKEN(state, newToken) {
      state.token = newToken
    },

    SAVE_USER(state, user) {
      state.user = user
    }
  },
  actions: {
    getToken({state}) {
      return state.token
    },

    initialize({commit}) {
      const token = Storage.get('apiToken')
      if (token) {
        commit('SAVE_TOKEN', token)
      }

      const user = Storage.getJSON('user')
      if (user) {
        commit('SAVE_USER', user)
      }
    },

    async authenticate(context, apiToken) {
      try {
        const response = await api.post('/authenticate', {token: apiToken})
        if (response.data) {
          Storage.save('apiToken', response.data.apiToken)
          context.commit('SAVE_TOKEN', response.data.apiToken)
          context.dispatch('getCurrentUser')
          return response.data.apiToken
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    },

    async login(context, credentials) {
      try {
        const response = await api.post('/authenticate', credentials)
        if (response.data) {
          Storage.save('apiToken', response.data.apiToken)
          context.commit('SAVE_TOKEN', response.data.apiToken)
          context.dispatch('getCurrentUser')
          return response.data.apiToken
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    },

    async getCurentUser({ state, commit }) {
      try {
        const response = await api.get('/me')
        if (response.data) {
          console.log(response.data)
          Storage.saveJSON('user', response.data)
          context.commit('SAVE_USER', response.data)
          return response.data
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    }
  },
  getters: {
    isAuthenticated: (state) => state.token != null
  },
}

export default store
