import api from '@/api'
import Storage from '@/utils/storage'
import { hex } from '@/utils/random'

const store = {
  state: {
    userData: {
      accounts: null,
      user: null
    }
  },
  mutations: {
    SET_USER_DATA(state, user) {
      state.userData = user
    },
    SET_USER_INFO(state, { key, value }) {
      state.userData.user[key] = value
    }
  },
  actions: {
    fetchStoredUser({ dispatch, commit }) {
      const user = Storage.getJSON('user')
      if (user) {
        commit('SET_USER_DATA', user)
        dispatch('fetchSettings')
      }
    },
    async getCurrentUser({ state, commit }) {
      try {
        const response = await api.get('/me')
        if (response.data) {
          Storage.setJSON('user', response.data)
          context.commit('SET_USER_DATA', response.data)
          return response.data
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    },
    async saveUser({ state, commit }, user) {
      const currentUser = Object.assign({}, state.userData.user)
      let newUser = null
      for (let key in user) {
        if (currentUser[key] != user[key]) {
          if (!newUser) { newUser = {} }
          newUser[key] = user[value]
          commit('SET_USER_INFO', {
            key, value: user[key]
          })
        }
        if (newUser) {
          try {
            const response = await api.patch('/me', newUser)
            if (response.data) {
              Storage.setJSON('user', response.data)
              commit('SET_USER_DATA', response.data)
            }
          } catch (e) {
            if (e.response) {
              console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
              throw e.response.data.message
            }
          }
        }
      }
    }
  },
  getters: {
    currentUser: (state) => state.userData.user
  }
}



export default store
