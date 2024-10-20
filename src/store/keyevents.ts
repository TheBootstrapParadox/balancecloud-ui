import { Module } from 'vuex';
import { EventState } from 'src/store/interfaces';

const store: Module<EventState, unknown> = {
  state: (): EventState => ({
    items: []
  }),
  mutations: {
    ADD_KEY_EVENT(state, keyEvent) {
      state.items.unshift(keyEvent);
      state.items = state.items.slice(0, 5);
    }
  },
  actions: {
    addKeyEvent({ commit }, keyEvent) {
      if (['control', 'meta', 'shift', 'alt'].includes(keyEvent.key)) {
        return;
      }
      commit('ADD_KEY_EVENT', keyEvent);
    }
  },
  getters: {
    keyEvents: (state) => state.items,
    latestKey: (state) => state.items[0]
  }
};

export default store;
