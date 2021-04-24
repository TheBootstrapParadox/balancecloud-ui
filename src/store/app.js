import { Platform } from 'quasar'

const store = {
  state: {
    isCordova: null,
    isFabVisible: false,
  },
  mutations: {
    SET_CORDOVA(state, isCordova) {
      state.isCordova = isCordova
    },

    SET_FAB_VISIBILITY (state, isVisible) {
      state.isFabVisible = isVisible;
    },
  },
  actions: {
    initialize({commit, dispatch}) {
      dispatch('fetchReward')
      dispatch('fetchStoredToken')
      dispatch('fetchStoredUser')
      commit('SET_CORDOVA', Platform.is.cordova)
    },

    setFabVisibility ({commit}, isVisible) {
      return new Promise((resolve, reject) => {
        commit('SET_FAB_VISIBILITY', isVisible);
        resolve();
      });
    },
  },
  getters: {
    isCordova: (state) => state.isCordova
  },
}

export default store
