const store = {
  state: {
    items: []
  },
  mutations: {
    ADD_KEY_EVENT(state, keyEvent) {
      state.items.unshift(keyEvent)
      state.items = state.items.slice(0,5)
    }
  },
  actions: {
    addKeyEvent({commit}, keyEvent) {
      commit('ADD_KEY_EVENT',keyEvent)
    }
  },
  getters: {
    keyEvents: (state) => state.items
  },
}

export default store
