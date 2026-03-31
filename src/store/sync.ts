import type { Module } from 'vuex';
import api from 'src/api/index';
import type { SyncState } from 'src/store/interfaces';
import {
  getPendingOps, removePendingOp, getPendingCount
} from 'src/services/syncQueue';

const store: Module<SyncState, unknown> = {
  state: (): SyncState => ({
    isSyncing: false,
    lastSync: null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    pendingOpsCount: 0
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
    },
    SET_PENDING_OPS_COUNT(state, count: number) {
      state.pendingOpsCount = count;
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
    },
    async updatePendingOpsCount({ commit }) {
      const count = await getPendingCount();
      commit('SET_PENDING_OPS_COUNT', count);
    },

    async flushPendingOps({ commit, dispatch }) {
      const ops = await getPendingOps();
      if (ops.length === 0) return;

      commit('SET_SYNCING', true);
      let flushed = 0;
      try {
        /* eslint-disable no-restricted-syntax, no-await-in-loop */
        for (const op of ops) {
          try {
            switch (op.method) {
              case 'POST': await api.post(op.url, op.body); break;
              case 'PUT': await api.put(op.url, op.body); break;
              case 'DELETE': await api.delete(op.url); break;
              default: break;
            }
            await removePendingOp(op.id);
            flushed++;
          } catch {
            break; // stop on first failure to preserve ordering
          }
        }
        /* eslint-enable no-restricted-syntax, no-await-in-loop */
      } finally {
        commit('SET_SYNCING', false);
      }

      if (flushed > 0) {
        await dispatch('getAccounts', true);
        dispatch('fetchTransactionNames').catch(() => { /* best-effort */ });
        dispatch('fetchSettings').catch(() => { /* best-effort */ });
        dispatch('recordSync');
      }

      const remaining = await getPendingCount();
      commit('SET_PENDING_OPS_COUNT', remaining);
    }
  },
  getters: {
    isSyncing: (state) => state.isSyncing,
    lastSync: (state) => state.lastSync,
    isOnline: (state) => state.isOnline,
    pendingOpsCount: (state) => state.pendingOpsCount
  }
};

export default store;
