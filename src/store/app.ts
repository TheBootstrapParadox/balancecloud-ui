import type { Module } from 'vuex';
import Storage from 'src/utils/storage';
import { AppState } from 'src/store/interfaces';
import { db } from 'src/services/localDb';

const store: Module<AppState, unknown> = {
  state: (): AppState => ({
    isCordova: null,
    isFabVisible: false,
    appHeaderHeight: 0
  }),
  mutations: {
    SET_CORDOVA(state, isCordova) {
      state.isCordova = isCordova;
    },

    SET_FAB_VISIBILITY(state, isVisible) {
      state.isFabVisible = isVisible;
    },

    SET_APP_HEADER_HEIGHT(state, height) {
      state.appHeaderHeight = height;
    }
  },
  actions: {
    calculateAppHeaderHeight({ commit }) {
      const height = (<HTMLElement>document.querySelector('.q-header')).offsetHeight;
      commit('SET_APP_HEADER_HEIGHT', height);
    },

    async initialize({ commit, dispatch }) {
      // Try IndexedDB first, then fall back to localStorage for migration
      const tokenEntry = await db.keyValue.get('accessToken');
      const accessToken = (tokenEntry?.value as string) || Storage.get<string>('accessToken');
      commit('SET_ACCESS_TOKEN', accessToken);
      await dispatch('fetchStoredToken');
      dispatch('fetchStoredUser');
    },

    setFabVisibility({ commit }, isVisible) {
      return new Promise((resolve) => {
        commit('SET_FAB_VISIBILITY', isVisible);
        resolve(isVisible);
      });
    }
  },
  getters: {
    isCordova: (state) => state.isCordova,
    appHeaderHeight: (state) => state.appHeaderHeight
  }
};

export default store;
