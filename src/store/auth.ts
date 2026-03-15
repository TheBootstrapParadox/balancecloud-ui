import type { Dispatch, Module } from 'vuex';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router/index';
import parseJwt from 'src/utils/jwt';
import type { AuthState, ErrorResponse } from 'src/store/interfaces';
import type { AxiosError } from 'axios';
import { db } from 'src/services/localDb';

// TODO: Move this configuration
const COUNTDOWN_TIMEOUT = 30;
const COUNTDOWN_REFRESH = 120;
const SCOPE = 'me';

async function requestOauthToken(
  dispatch: Dispatch,
  tokenRequestData: Record<string, string>
) {
  try {
    const { data } = await api.post(
      `${process.env.API_HOST}/oauth/token`,
      tokenRequestData
    );

    dispatch('setAuthTokens', data);
    return data;
  } catch (e) {
    const { response } = <AxiosError<ErrorResponse>>e;
    if (response.status) {
      console.warn(`HTTP Error ${response.status} ${response.statusText}`);
      if (
        response.data?.error === 'invalid_grant'
        || response.data?.code === 10
        || response.data?.status === 401
      ) {
        throw new RangeError('Your username and/or password is incorrect.');
      } else if (response.data?.message) {
        throw new Error(response.data.message);
      } else {
        throw new Error('An unexpected error has occurred.');
      }
    } else {
      throw e;
    }
  }
}

const store: Module<AuthState, unknown> = {
  state: (): AuthState => ({
    timeoutCountdown: null,
    accessToken: null,
    refreshToken: null,
    expiresIn: null
  }),
  mutations: {
    SET_ACCESS_TOKEN(state, accesstoken) {
      state.accessToken = accesstoken;
    },
    SET_REFRESH_TOKEN(state, refreshToken) {
      state.refreshToken = refreshToken;
    },
    SET_ACCESS_TOKEN_EXPIRY(state, expiry) {
      state.expiresIn = expiry;
    },
    SET_TIMEOUT_COUNTDOWN(state, timeoutCountdown) {
      state.timeoutCountdown = timeoutCountdown;
    }
  },
  actions: {
    async fetchStoredToken({ commit, dispatch, getters }, force = false) {
      // See if we need to refresh
      const token = parseJwt(getters.token);
      const isExpired = token
        ? new Date(token.payload.exp * 1000) < new Date()
        : true;
      (window as unknown as { token: Record<string, string> }).token = token;
      if (!isExpired && !force) return;

      // Try IndexedDB first, then fall back to localStorage for migration
      const storedEntry = await db.keyValue.get('refreshToken');
      const refreshToken = (storedEntry?.value as string) || Storage.get<string>('refreshToken');
      if (refreshToken) {
        commit('SET_REFRESH_TOKEN', refreshToken);
        try {
          await dispatch('refreshOauthToken');
        } catch {
          console.debug('Stored token no longer valid');
          dispatch('logout');
        }
      }
    },

    countDownTokenExpiry({ dispatch, commit, state }) {
      const timeoutCountdown = setTimeout(() => {
        commit('SET_ACCESS_TOKEN_EXPIRY', state.expiresIn - COUNTDOWN_TIMEOUT);
        if (state.expiresIn < COUNTDOWN_REFRESH) {
          dispatch('pauseCountdownExpiry');
          dispatch('refreshOauthToken');
        } else {
          dispatch('countDownTokenExpiry');
        }
      }, COUNTDOWN_TIMEOUT * 1000);
      commit('SET_TIMEOUT_COUNTDOWN', timeoutCountdown, { root: true });
    },

    pauseCountdownExpiry({ state, commit }) {
      clearTimeout(state.timeoutCountdown);
      commit('SET_TIMEOUT_COUNTDOWN', null, { root: true });
    },

    async getOauthToken({ dispatch }, credentials) {
      const { username, password } = credentials;
      const data = await requestOauthToken(dispatch, {
        client_id: process.env.CLIENT_ID,
        client_secret: process.env.CLIENT_SECRET,
        grant_type: 'password',
        scope: SCOPE,
        username,
        password
      });

      dispatch('setAuthTokens', data);
      (window as unknown as { token: Record<string, string> }).token = JSON.parse(atob(data.accessToken.split('.')[1]));
      await dispatch('getSelf');
    },

    // TODO: This is a WET version of the above
    async refreshOauthToken({ dispatch, getters }) {
      const { refreshToken } = getters;
      const data = await requestOauthToken(dispatch, {
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: process.env.CLIENT_ID,
        client_secret: process.env.CLIENT_SECRET,
        scope: SCOPE
      });

      dispatch('setAuthTokens', data);
    },

    async setAuthTokens({ commit, dispatch }, data) {
      if (!data) {
        throw new Error('An unexpected error occurred after sign-in.');
      }

      // Persist tokens to IndexedDB (primary) and keep localStorage for migration fallback
      await db.keyValue.put({ key: 'accessToken', value: data.accessToken });
      await db.keyValue.put({ key: 'refreshToken', value: data.refreshToken });
      Storage.set('accessToken', data.accessToken);
      Storage.set('refreshToken', data.refreshToken);
      commit('SET_ACCESS_TOKEN', data.accessToken);
      commit('SET_REFRESH_TOKEN', data.refreshToken);
      commit('SET_ACCESS_TOKEN_EXPIRY', data.expiresIn);

      dispatch('countDownTokenExpiry');
    },

    async getSelf({ dispatch }) {
      await dispatch('getCurrentUser');
      await dispatch('getAccounts', true);
      dispatch('fetchTransactionNames');
    },

    async authenticate({ commit, dispatch }, accessToken) {
      try {
        const { data } = await api.post('/authenticate', {
          token: accessToken
        });
        if (!data) {
          throw new Error(
            'An unexpected error occurred during authentication.'
          );
        }
        await db.keyValue.put({ key: 'accessToken', value: data.accessToken });
        Storage.set('accessToken', data.accessToken);
        commit('SET_ACCESS_TOKEN', data.accessToken);
        dispatch('getCurrentUser');
        return data.accessToken;
      } catch (e) {
        const exception = <AxiosError<ErrorResponse>>e;
        if (exception.response) {
          console.warn(
            `HTTP Error ${exception.response.status} ${exception.response.statusText}`
          );
          throw exception.response.data.message;
        } else {
          throw e;
        }
      }
    },

    async registerUser(_context, form) {
      const response = await api.post('/register', form);
      return response.data;
    },

    async logout({ commit }) {
      commit('SET_ACCESS_TOKEN', null);
      commit('SET_REFRESH_TOKEN', null);
      commit('SET_USER_DATA', null);
      commit('SET_ACCOUNTS', []);

      Storage.remove('accessToken');
      Storage.remove('refreshToken');
      Storage.remove('user');
      Storage.remove('settings');

      // Clear all local IndexedDB data on sign-out
      await db.accounts.clear();
      await db.transactions.clear();
      await db.transactionNames.clear();
      await db.keyValue.clear();
      await db.pendingOps.clear();

      Router.replace('/signin');
    }
  },
  getters: {
    isAuthenticated: (state) => state.accessToken != null,
    token: (state) => state.accessToken,
    refreshToken: (state) => state.refreshToken
  }
};

export default store;
