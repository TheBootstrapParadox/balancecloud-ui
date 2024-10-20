import type { Module } from 'vuex';
import type { AxiosError } from 'axios';

import type { ErrorResponse } from 'src/store/interfaces';
import type { User, Uuid } from 'src/types/models';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router';
import { hex } from 'src/utils/random';

type UserProp = keyof User

interface SaveProps {
  id: Uuid;
  username: string;
  email: string;
  name: string;
}

export interface UserState {
  user: User;
  saveState: string;
  saveProps: Partial<SaveProps>[];
  saveDelayMs: number;
}

const store: Module<UserState, unknown> = {
  state: {
    user: null,
    saveState: null,
    saveProps: [],
    saveDelayMs: 1000
  },
  mutations: {
    SET_USER_DATA(state, user) {
      state.user = user;
    },
    SET_USER_INFO(state, { key, value }) {
      state.user[key as UserProp] = value;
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
        dispatch('getCurrentUser').then(() => {
          dispatch('fetchSettings').then((settings) => {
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
        const { response } = e as AxiosError<ErrorResponse>;
        if (response) {
          console.warn(
            `HTTP Error ${response.status} ${response.statusText}`
          );
          throw response.data.message;
        } else {
          throw e;
        }
      }
    },
    saveUserValue({ state, commit, dispatch }, { key, value }) {
      const currentUser = { ...state.user };
      if (currentUser[key as UserProp] !== value) {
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
          const userData: Partial<User> = {};
          state.saveProps.forEach((prop) => {
            Object.keys(prop).forEach((k) => {
              userData[k as keyof SaveProps] = prop[k as keyof SaveProps];
            });
          });

          api
            .patch('/me', userData)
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
                console.warn(
                  `HTTP Error ${e.response.status} ${e.response.statusText}`
                );
                throw e.response.data.message;
              }
            });
        }
      }, state.saveDelayMs);
    }
  },
  getters: {
    currentUser: (state) => state.user
  }
};

export default store;
