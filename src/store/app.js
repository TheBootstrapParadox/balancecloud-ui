import api from '@/api'
import Storage from '@/utils/storage'
import router from '@/router'

const store = {
  state: {
    isCordova: null,
    fabIsVisible: false,
  },
  mutations: {
    SET_CORDOVA(state, isCordova) {
      state.isCordova = isCordova
    },

    SET_FAB_VISIBILITY (state, isVisible) {
      state.fabIsVisible = isVisible;
    },
  },
  actions: {
    initialize({commit, dispatch}) {
      dispatch('fetchReward')
      dispatch('fetchStoredToken')
      dispatch('fetchStoredUser')
      commit('SET_CORDOVA', (typeof(cordova) != 'undefined'))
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
