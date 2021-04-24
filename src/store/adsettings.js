import api from "src/api/index"
import Storage from "src/utils/storage"

const interval = (1000 * 60 * 60) // one hour

const store = {
  state: {
    rewardExpiry: null,
  },
  mutations: {
    SET_REWARD_EXPIRY(state, expiry) {
      state.rewardExpiry = new Date(expiry)
    }
  },
  actions: {
    async fetchReward({getters, commit}) {
      let reward
      if (getters.isAuthenticated) {
        reward = (await api.get('/rewards')).data[0]
      } else {
        reward = Storage.getJSON('reward')
      }
      console.log(reward)
      if (reward && reward.hasOwnProperty('expiresAt')) {
        commit('SET_REWARD_EXPIRY', reward.expiresAt)
      }
    },

    setReward({commit}, reward) {
      Storage.setJSON('reward', reward)
      commit('SET_REWARD_EXPIRY', reward.expiresAt)
    }
  },
  getters: {
    rewardExpired: (state) => state.rewardExpiry < new Date,
    rewardExpiry: (state) => state.rewardExpiry
  }
}



export default store
