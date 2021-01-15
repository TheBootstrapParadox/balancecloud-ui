import api from '@/api'
import Storage from '@/utils/storage'
import router from '@/router'

const store = {
  state: {
    isCordova: null,
    token: null,
    fabIsVisible: false,
  },
  mutations: {
    SET_CORDOVA(state, isCordova) {
      state.isCordova = isCordova
    },

    SET_TOKEN(state, newToken) {
      state.token = newToken
    },

    SET_FAB_VISIBILITY (state, isVisible) {
      state.fabIsVisible = isVisible;
    },
  },
  actions: {
    getToken({state}) {
      return state.token
    },

    initialize({commit, dispatch}) {
      const token = Storage.get('apiToken')
      if (token) {
        commit('SET_TOKEN', token)
      }

      const user = Storage.getJSON('user')
      if (user) {
        commit('SET_USER', user)
        dispatch('fetchSettings')
      }

      commit('SET_CORDOVA', (typeof(cordova) != 'undefined'))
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
          Storage.save('apiToken', response.data.accessToken)
          context.commit('SET_TOKEN', response.data.accessToken)
          context.dispatch('getCurrentUser')
          return response.data.accessToken
        }
      } catch(e) {
        if (e.status) {
          console.warn(`HTTP Error ${e.status} ${e.statusText}`)
          if (e.status == 400) {
            throw "Your sign-in details are incorrect"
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

    async authenticate(context, apiToken) {
      try {
        const response = await api.post('/authenticate', {token: apiToken})
        if (response.data) {
          Storage.save('apiToken', response.data.apiToken)
          context.commit('SET_TOKEN', response.data.apiToken)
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
          context.commit('SET_TOKEN', response.data.apiToken)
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

    async registerUser(context, form) {
      try {
        const response = await api.post('/register', form)
        return response.data
      } catch(e) {
        throw e.response.data.message
      }
    },

    async logout(context) {
      try {
        Storage.delete('apiToken')
        context.commit('SET_TOKEN',null)
        context.commit('SET_USER', null)
        router.replace('/signin')
      } catch(e) {
        throw e
      }
    },

    setFabVisibility ({commit}, isVisible) {
      return new Promise((resolve, reject) => {
        commit('SET_FAB_VISIBILITY', isVisible);
        resolve();
      });
    },
  },
  getters: {
    isAuthenticated: (state) => state.token != null,
    isCordova: (state) => state.isCordova
  },
}

export default store
