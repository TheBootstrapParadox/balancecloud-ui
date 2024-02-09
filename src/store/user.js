import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router';
import { hex } from 'src/utils/random';

const saveDelayMs = 1000;

const store = {
  state: {
    user: null,
    saveState: null,
    saveProps: []
  },
  mutations: {
    SET_USER_DATA(state, user) {
      state.user = user;
    },
    SET_USER_INFO(state, { key, value }) {
      state.user[key] = value;
    },
    SET_USER_SAVE_STATE(state, value) {
      state.saveState = value;
    },
    PUSH_SAVE_PROP(state, value) {
      state.saveProps.push(value);
    },
    CLEAR_SAVE_PROPS(state) {
      state.saveProps = [];
    }
  },
  actions: {
    fetchStoredUser({ dispatch, commit, getters }) {
      const user = Storage.getJSON('user');
      if (user && getters.isAuthenticated) {
        commit('SET_USER_DATA', user);
        dispatch('getCurrentUser')
          .then(() => {
            dispatch('fetchSettings')
              .then((settings) => {
                if (settings.defaultAccount && settings.defaultAccount !== '') {
                  // go to default account
                  Router.replace(`/app/accounts/${settings.defaultAccount}`);
                }
              });
          });
      }
    },
    async getCurrentUser({ commit, dispatch }) {
      try {
        const { data } = await api.get('/me');
        if (!data) {
          return null;
        }
        // dispatch('fetchReward');
        dispatch('fetchTransactionNames');
        commit('SET_USER_DATA', data);
        Storage.setJSON('user', data);
        return data;
      } catch (e) {
        if (e.response) {
          console.warn(`HTTP Error ${e.response.status} ${e.response.statusText}`);
          throw e.response.data.message;
        } else {
          throw e;
        }
      }
    },
    saveUserValue({ state, commit, dispatch }, { key, value }) {
      const currentUser = { ...state.user };
      if (currentUser[key] !== value) {
        commit('SET_USER_INFO', { key, value });
        dispatch('queueSaveUserValue', key);
      }
    },

    queueSaveUserValue({ state, commit }, key) {
      const stateHex = hex();
      commit('PUSH_SAVE_PROP', key);
      commit('SET_USER_SAVE_STATE', stateHex);
      setTimeout(() => {
        if (state.saveState === stateHex) {
          const userData = {};
          state.saveProps.forEach((propKey) => {
            userData[propKey] = state.user[propKey];
          });

          api.patch('/me', userData)
            .then((response) => {
              if (response.data) {
                Storage.setJSON('user', response.data);
                commit('SET_USER_DATA', response.data);
              }
            })
            .then(() => {
              commit('SET_USER_SAVE_STATE', null);
              commit('CLEAR_SAVE_PROPS');
            })
            .catch((e) => {
              if (e.response) {
                console.warn(`HTTP Error ${e.response.status} ${e.response.statusText}`);
                throw e.response.data.message;
              }
            });
        }
      }, saveDelayMs);
    }
  },
  getters: {
    currentUser: (state) => state.user
  }
};

export default store;
