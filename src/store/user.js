import api from '@/api'
import Storage from '@/utils/storage'

const store = {
  state: {
    user: null
  },
  mutations: {
    SET_USER(state, user) {
      state.user = user
    },
  },
  actions: {
    async getCurrentUser({ state, commit }) {
      try {
        console.log(`getting self`)
        const response = await api.get('/me')
        if (response.data) {
          Storage.setJSON('user', response.data)
          context.commit('SET_USER', response.data)
          return response.data
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    },
  },
  getters: {
    currentUser: (state) => state.user.user
  }
}



export default store
