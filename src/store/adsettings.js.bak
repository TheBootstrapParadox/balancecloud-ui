import api from 'src/api/index';
import Storage from 'src/utils/storage';

// const interval = (1000 * 60 * 60); // one hour

const store = {
  state: () => ({
    rewardExpiry: null
  }),
  mutations: {
    SET_REWARD_EXPIRY(state, expiry) {
      state.rewardExpiry = new Date(expiry);
    }
  },
  actions: {
    async fetchReward({ getters, dispatch }) {
      let reward;
      if (getters.isAuthenticated) {
        const { data } = (await api.get('/rewards'));
        // eslint-disable-next-line prefer-destructuring
        reward = data[0];
      } else {
        reward = Storage.getJSON('reward');
      }
      if (reward && 'expiresAt' in reward) {
        dispatch('setReward', reward);
      }
    },

    setReward({ commit }, reward) {
      Storage.setJSON('reward', reward);
      commit('SET_REWARD_EXPIRY', reward.expiresAt);
    }
  },
  getters: {
    rewardExpired: (state) => state.rewardExpiry < new Date(),
    rewardExpiry: (state) => state.rewardExpiry
  }
};

export default store;
