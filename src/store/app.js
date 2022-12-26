import { Platform } from 'quasar';

const store = {
  state: {
    isCordova: null,
    isFabVisible: false,
    appHeaderHeight: 0,
  },
  mutations: {
    SET_CORDOVA(state, isCordova) {
      state.isCordova = isCordova;
    },

    SET_FAB_VISIBILITY(state, isVisible) {
      state.isFabVisible = isVisible;
    },

    SET_APP_HEADER_HEIGHT(state, height) {
      state.appHeaderHeight = height;
    },
  },
  actions: {
    calculateAppHeaderHeight({ commit }) {
      const height = document.querySelector('.q-header').offsetHeight;
      console.debug(height);
      commit('SET_APP_HEADER_HEIGHT', height);
    },
    initialize({ commit, dispatch }) {
      dispatch('fetchReward');
      dispatch('fetchStoredToken');
      dispatch('fetchStoredUser');
      commit('SET_CORDOVA', Platform.is.cordova);
    },

    setFabVisibility({ commit }, isVisible) {
      return new Promise((resolve) => {
        commit('SET_FAB_VISIBILITY', isVisible);
        resolve();
      });
    },
  },
  getters: {
    isCordova: (state) => state.isCordova,
    appHeaderHeight: (state) => state.appHeaderHeight,
  },
};

export default store;
