import type { Module } from 'vuex';
import type { SyncState } from 'src/store/interfaces';

const store: Module<SyncState, unknown> = {
  state: (): SyncState => ({
    isSyncing: false,
    lastSync: null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true
  }),
  mutations: {
    SET_SYNCING(state, value: boolean) {
      state.isSyncing = value;
    },
    SET_LAST_SYNC(state) {
      state.lastSync = new Date();
    },
    SET_ONLINE(state, value: boolean) {
      state.isOnline = value;
    }
  },
  actions: {
    setSyncingState({ commit }, value: boolean) {
      commit('SET_SYNCING', value);
    },
    recordSync({ commit }) {
      commit('SET_LAST_SYNC');
    },
    setOnlineState({ commit }, value: boolean) {
      commit('SET_ONLINE', value);
    }
  },
  getters: {
    isSyncing: (state) => state.isSyncing,
    lastSync: (state) => state.lastSync,
    isOnline: (state) => state.isOnline
  }
};

export default store;
