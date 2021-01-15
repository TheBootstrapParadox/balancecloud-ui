const store = {
  state: {
    adMobIds: {
      banner: null,
      interstitial: null,
      reward: null,
    },
    bannerCreated: false,
    bannerDisplaying: false,
    bannerPosition: 0,
    interstitialCreated: false,
    interstitialDisplaying: false,
    rewardCreated: false,
    rewardDisplaying: false,
  },
  mutations: {
    SET_ADMOB_BANNER_ID(state, banner) {
      state.adMobIds.banner = banner
    },
    SET_ADMOB_INTERSTITIAL_ID(state, interstitial) {
      state.adMobIds.interstitial = interstitial
    },
    SET_ADMOB_INTERSTITIAL_ID(state, reward) {
      state.adMobIds.reward = reward
    },
    SET_ADMOB_BANNER_CREATED(state,setting) {
      state.bannerCreated = setting
    },
    SET_ADMOB_BANNER_POSITION(state,setting) {
      state.bannerPosition = setting
    },
    SET_ADMOB_BANNER_DISPLAYING(state,setting) {
      state.bannerDisplaying = setting
    },
    SET_ADMOB_INTERSTITIAL_CREATED(state,setting) {
      state.interstitialCreated = setting
    },
    SET_ADMOB_INTERSTITIAL_DISPLAYING(state,setting) {
      state.interstitialDisplaying = setting
    },
    SET_ADMOB_REWARD_CREATED(state,setting) {
      state.rewardCreated = setting
    },
    SET_ADMOB_REWARD_DISPLAYING(state,setting) {
      state.rewardDisplaying = setting
    },
  },
  actions: {
    setAdMobIds({ commit }, { banner, interstitial, reward }) {
      if (typeof cordova != 'undefined') {
        if (banner) commit('SET_ADMOB_BANNER_ID', banner)
        if (interstitial) commit('SET_ADMOB_INTERSTITIAL_ID', interstitial)
        if (reward) commit('SET_ADMOB_REWARD_ID', reward)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    disableAds({ commit }) {
      commit('SET_ADMOB_BANNER_CREATED',false)
      commit('SET_ADMOB_BANNER_DISPLAYING',false)
      commit('SET_ADMOB_INTERSTITIAL_CREATED',false)
      commit('SET_ADMOB_INTERSTITIAL_DISPLAYING',false)
      commit('SET_ADMOB_REWARD_CREATED',false)
      commit('SET_ADMOB_REWARD_DISPLAYING',false)
    },

    createBanner({ state, commit }, { position = null, autoShow = null }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          if (state.bannerCreated) {
            throw new Error("Banner already created")
            return
          } else {
            const adId = state.adMobIds.banner
            if (autoShow == null) autoShow = false
            if (position == null) position = AdMob.AD_POSITION.BOTTOM_CENTER
            AdMob.createBanner({
              adId, position, autoShow
            }, (success) => {
              console.log(success)
              commit('SET_ADMOB_BANNER_CREATED', true)
              commit('SET_ADMOB_BANNER_POSITION', position)
              resolve()
            }, (error) => {
              commit('SET_ADMOB_BANNER_CREATED', false)
              reject(error)
            })
          }
        } else {
          throw new Error("This is not a Cordova project")
        }
      })
    },

    showBanner({ state, commit }, position = null) {
      return new Promise((resolve,reject) => {
        if (typeof cordova != 'undefined') {
          if (!state.bannerDisplaying)
          AdMob.showBanner(position || state.bannerPosition)
          commit('SET_ADMOB_BANNER_DISPLAYING', true)
          resolve()
        } else {
          reject(new Error("This is not a Cordova project"))
        }
      })
    },

    hideBanner({ state, commit }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          AdMob.hideBanner()
          commit('SET_ADMOB_BANNER_DISPLAYING',false)
          resolve()
        } else {
          reject (new Error("This is not a Cordova project"))
        }
      })
    },

    removeBanner({ state, commit }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          AdMob.removeBanner()
          commit('SET_ADMOB_BANNER_DISPLAYING',false)
          commit('SET_ADMOB_BANNER_CREATED',false)
          resolve()
        } else {
          reject(Error("This is not a Cordova project"))
        }
      })
    },

    prepareInterstitial({ state, commit }, { autoShow = null }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          if (state.interstitialCreated) {
            resolve()
            console.warn("Interstitial already prepared")
          }
          const adId = state.adMobIds.banner
          if (autoShow == null) autoShow = false
          AdMob.prepareInterstitial({ adId, autoShow }, (success) => {
            console.log(success)
            commit('SET_ADMOB_INTERSTITIAL_CREATED', true)
            resolve()
          }, (error) => {
            commit('SET_ADMOB_INTERSTITIAL_CREATED', false)
            reject(error)
          })
          commit('SET_ADMOB_INTERSTITIAL_CREATED', true)
        } else {
          reject(Error("This is not a Cordova project"))
        }
      })
    },

    showInterstitial({ state, commit }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          if (!state.bannerDisplaying)
          AdMob.showInterstitial((success) => {
            resolve()
          }, (error) => {
            reject(error)
          })
        } else {
          reject(new Error("This is not a Cordova project"))
        }
      })
    },

    /**
     * @return Promise
    **/
    isInterstitialReady({ state, commit }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          AdMob.isInterstitialReady((ready) => {
            if (ready) resolve()
            else reject()
          })
        } else {
          reject (new Error("This is not a Cordova project"))
        }
      })
    },

    prepareReward({ state, commit }, { autoShow }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          if (state.rewardCreated) {
            throw new Error("Reward already prepared")
            return
          }
          const adId = state.adMobIds.reward
          AdMob.prepareRewardVideoAd({ adId, autoShow }, (success) => {
            console.log(success)
            commit('SET_ADMOB_REWARD_CREATED', true)
            resolve()
          }, (error) => {
            commit('SET_ADMOB_REWARD_CREATED', false)
            reject()
          })
          commit('SET_ADMOB_REWARD_CREATED', true)
        } else {
          throw new Error("This is not a Cordova project")
        }
      })
    },

    showReward({ state, commit }) {
      return new Promise((resolve, reject) => {
        if (typeof cordova != 'undefined') {
          AdMob.showRewardVideoAd((success) => {
            commit('SET_ADMOB_REWARD_CREATED', false)
            resolve()
          }, (error) => {
            commit('SET_ADMOB_REWARD_CREATED', false)
            reject(error)
          })
        } else {
          throw new Error("This is not a Cordova project")
        }
      })
    },
  },
  getters: {
    adMobBannerReady: (state) => state.bannerCreated,
    adMobBannerDisplaying: (state) => state.bannerDisplaying,
    adMobInterstitialReady: (state) => state.interstitialCreated,
    adMobInterstitialDisplaying: (state) => state.interstitialDisplaying,
    adMobRewardReady: (state) => state.rewardCreated,
  }
}

export default store
