import type { Module } from 'vuex';

interface State {

}

const store: Module<State, unknown> = {
  state: (): State => ({}),
  mutations: {},
  actions: {},
  getters: {}
};

export default store;
