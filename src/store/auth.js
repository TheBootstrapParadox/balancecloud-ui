import api from '@/api'
import Storage from '@/utils/storage'
import Router from '@/router'

const store = {
  state: {
    token: null,
  },
  mutations: {
    SET_TOKEN(state, newToken) {
      state.token = newToken
    },
  },
  actions: {
    fetchStoredToken({commit}) {
      const token = Storage.get('accessToken')
      if (token) {
        commit('SET_TOKEN', token)
      }
    },

    async getOauthToken(context, credentials) {
      try {
        const response = await api.post(`${process.env.API_HOST}/oauth/token`,{
        	client_id: process.env.CLIENT_ID,
        	client_secret: process.env.CLIENT_SECRET,
        	grant_type: "password",
        	username: credentials.username,
        	password: credentials.password,
        	scope: "*"
        })
        if (response.data) {
          Storage.save('accessToken', response.data.accessToken)
          context.commit('SET_TOKEN', response.data.accessToken)
          await context.dispatch('getCurrentUser')
          await context.dispatch('getAccounts', true)
          return response.data.accessToken
        }
      } catch(e) {
        if (e.status) {
          console.warn(`HTTP Error ${e.status} ${e.statusText}`)
          if (e.status == 400) {
            throw "Your sign-in details are incorrect."
          } else if (e.data && (e.data.error == 'invalid_grant' || e.data.code == 10)) {
            throw `Your username and/or password is incorrect.`
          } else if (e.data && e.data.message ){
            throw e.data.message
          } else {
            throw "An unexpected error has occurred."
          }
        } else {
          throw e
        }
      }
    },

    async authenticate(context, accessToken) {
      try {
        const response = await api.post('/authenticate', {token: accessToken})
        if (response.data) {
          Storage.save('accessToken', response.data.accessToken)
          context.commit('SET_TOKEN', response.data.accessToken)
          context.dispatch('getCurrentUser')
          return response.data.accessToken
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    },

    // TODO: I don't see this login action dispatched from anywhere. Is this used?
    async login(context, credentials) {
      throw ("This action is no longer supported.")
      try {
        const response = await api.post('/authenticate', credentials)
        if (response.data) {
          Storage.save('accessToken', response.data.accessToken)
          context.commit('SET_TOKEN', response.data.accessToken)
          context.dispatch('getCurrentUser')
          return response.data.accessToken
        }
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusTex}`)
          throw e.response.data.message
        }
      }
    },

    async registerUser(context, form) {
      try {
        const response = await api.post('/register', form)
        return response.data
      } catch(e) {
        throw(e)
      }
    },

    async logout({ commit }) {
      try {
        commit('SET_TOKEN',null)
        commit('SET_USER_DATA', null)
        commit('SET_ACCOUNTS', [])

        Storage.delete('accessToken')
        Storage.delete('user')
        Storage.delete('settings')

        Router.replace('/signin')
      } catch(e) {
        throw e
      }
    },
  },
  getters: {
    isAuthenticated: (state) => state.token != null,
    token: (state) => state.token,
  }
}

export default store
