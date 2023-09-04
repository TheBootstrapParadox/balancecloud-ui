import { Platform } from 'quasar';
import Storage from 'src/utils/storage';

const store = {
  state: () => ({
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
      const height = document.querySelector('.q-header').offsetHeight;
      commit('SET_APP_HEADER_HEIGHT', height);
    },

    async initialize({ commit, dispatch }) {
      commit('SET_ACCESS_TOKEN', Storage.get('accessToken'));
      await dispatch('fetchStoredToken');
      dispatch('fetchStoredUser');
      await dispatch('fetchReward');
      commit('SET_CORDOVA', Platform.is.cordova);
    },

    setFabVisibility({ commit }, isVisible) {
      return new Promise((resolve) => {
        commit('SET_FAB_VISIBILITY', isVisible);
        resolve();
      });
    }
  },
  getters: {
    isCordova: (state) => state.isCordova,
    appHeaderHeight: (state) => state.appHeaderHeight
  }
};

export default store;
