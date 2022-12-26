import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router/index';

const store = {
  state: {
    token: null,
  },
  mutations: {
    SET_TOKEN(state, newToken) {
      state.token = newToken;
    },
  },
  actions: {
    fetchStoredToken({ commit }) {
      const token = Storage.get('accessToken');
      if (token) {
        commit('SET_TOKEN', token);
      }
    },

    async getOauthToken(context, credentials) {
      try {
        const { data } = await api.post(`${process.env.API_HOST}/oauth/token`, {
          client_id: process.env.CLIENT_ID,
          client_secret: process.env.CLIENT_SECRET,
          grant_type: 'password',
          username: credentials.username,
          password: credentials.password,
          scope: '*',
        });

        if (!data) {
          throw new Error('An unexpected error occurred after sign-in.');
        }

        Storage.set('accessToken', data.accessToken);
        context.commit('SET_TOKEN', data.accessToken);
        await context.dispatch('getCurrentUser');
        await context.dispatch('getAccounts', true);
        return data.accessToken;
      } catch (e) {
        if (e.status) {
          // console.warn(`HTTP Error ${e.status} ${e.statusText}`)
          if (e.data && (e.data.error === 'invalid_grant' || e.data.code === 10)) {
            throw new Error('Your username and/or password is incorrect.');
          } else if (e.data && e.data.message) {
            throw new Error(e.data.message);
          } else {
            throw new Error('An unexpected error has occurred.');
          }
        } else {
          throw e;
        }
      }
    },

    async authenticate(context, accessToken) {
      try {
        const { data } = await api.post('/authenticate', { token: accessToken });
        if (!data) {
          throw new Error('An unexpected error occurred during authentication.');
        }
        Storage.set('accessToken', data.accessToken);
        context.commit('SET_TOKEN', data.accessToken);
        context.dispatch('getCurrentUser');
        return data.accessToken;
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusText}`);
          throw e.response.data.message;
        } else {
          throw e;
        }
      }
    },

    async registerUser(context, form) {
      const response = await api.post('/register', form);
      return response.data;
    },

    async logout({ commit }) {
      commit('SET_TOKEN', null);
      commit('SET_USER_DATA', null);
      commit('SET_ACCOUNTS', []);

      Storage.remove('accessToken');
      Storage.remove('user');
      Storage.remove('settings');

      Router.replace('/signin');
    },
  },
  getters: {
    isAuthenticated: (state) => state.token != null,
    token: (state) => state.token,
  },
};

export default store;
