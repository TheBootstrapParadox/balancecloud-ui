const store = {
  state: {
    adMobIds: {
      banner: null,
      interstitial: null,
      reward: null,
    },
    bannerCreated: false,
    bannerDisplaying: false,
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
    SET_ADMOB_BANNER_CREATED(state,setting) {
      state.bannerCreated = setting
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
      commit('SET_ADMOB_BANNER_CREATED',false);
      commit('SET_ADMOB_BANNER_DISPLAYING',false);
      commit('SET_ADMOB_INTERSTITIAL_CREATED',false);
      commit('SET_ADMOB_INTERSTITIAL_DISPLAYING',false);
      commit('SET_ADMOB_REWARD_CREATED',false);
      commit('SET_ADMOB_REWARD_DISPLAYING',false);
    },

    createBanner({ state, commit }, { position, autoShow = null }) {
      if (typeof cordova != 'undefined') {
        if (state.bannerCreated) {
          throw new Error("Banner already created")
          return;
        } else {
          const adId = state.adMobIds.banner
          if (autoShow == null) autoShow = false
          AdMob.createBanner({
            adId, position, autoShow
          }, (success) => {
            console.log(success)
            commit('SET_ADMOB_BANNER_CREATED', true)
          }, (error) => {
            commit('SET_ADMOB_BANNER_CREATED', false)
            throw error
          });
        }
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    showBanner({ state, commit }) {
      if (typeof cordova != 'undefined') {
        if (!state.bannerDisplaying)
        AdMob.showBanner();
        commit('SET_ADMOB_BANNER_DISPLAYING', true)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    hideBanner({ state, commit }) {
      if (typeof cordova != 'undefined') {
        AdMob.hideBanner();
        commit('SET_ADMOB_BANNER_DISPLAYING',false)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    removeBanner({ state, commit }) {
      if (typeof cordova != 'undefined') {
        AdMob.removeBanner();
        commit('SET_ADMOB_BANNER_DISPLAYING',false)
        commit('SET_ADMOB_BANNER_CREATED',false)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    prepareInterstitial({ state, commit }, { autoShow = null }) {
      if (typeof cordova != 'undefined') {
        if (state.interstitialCreated) {
          throw new Error("Interstitial already prepared")
          return;
        }
        const adId = state.adMobIds.banner
        if (autoShow == null) autoShow = false
        AdMob.prepareInterstitial({ adId, autoShow }, (success) => {
          console.log(success)
          commit('SET_ADMOB_INTERSTITIAL_CREATED', true)
        }, (error) => {
          commit('SET_ADMOB_INTERSTITIAL_CREATED', false)
          throw error
        });
        commit('SET_ADMOB_INTERSTITIAL_CREATED', true)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    showInterstitial({ state, commit }) {
      if (typeof cordova != 'undefined') {
        if (!state.bannerDisplaying)
        AdMob.showInterstitial();
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    /**
     * @return Promise
    **/
    isInterstitialReady({ state, commit }) {
      if (typeof cordova != 'undefined') {
        return new Promise((resolve, reject) => {
          AdMob.isInterstitialReady((ready) => {
            if (ready) resolve();
            else reject();
          });
        });
        commit('SET_ADMOB_BANNER_DISPLAYING',false)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    prepareReward({ state, commit }) {
      if (typeof cordova != 'undefined') {
        if (state.interstitialCreated) {
          throw new Error("Interstitial already prepared")
          return;
        }
        const adId = state.adMobIds.banner
        AdMob.prepareRewardVideoAd({ adId, autoShow }, (success) => {
          console.log(success)
          commit('SET_ADMOB_REWARD_CREATED', true)
        }, (error) => {
          commit('SET_ADMOB_REWARD_CREATED', false)
          throw error
        });
        commit('SET_ADMOB_REWARD_CREATED', true)
      } else {
        throw new Error("This is not a Cordova project")
      }
    },

    showReward({ state, commit }) {
      if (typeof cordova != 'undefined') {
        if (!state.bannerDisplaying)
        AdMob.showRewardVideoAd();
      } else {
        throw new Error("This is not a Cordova project")
      }
    },
  },
  getters: {
    adMobBannerReady: (state) => state.bannerCreated,
    adMobBannerDisplaying: (state) => state.bannerDisplaying,
    adMobInterstitialReady: (state) => state.interstitialCreated,
    adMobInterstitialDisplaying: (state) => state.interstitialDisplaying,
  }
}

export default store
