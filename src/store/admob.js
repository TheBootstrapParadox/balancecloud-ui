// Refactor for Admobplus

const bottom = 'bottom'

const store = {
  state: {
    adMobIds: {
      android: {
        banner: null,
        interstitial: null,
        reward: null,
      },
      ios: {
        banner: null,
        interstitial: null,
        reward: null,
      }
    },
    bannerDisplaying: false,
    bannerPosition: 0,
    interstitialDisplaying: false,
    rewardDisplaying: false,
    adFreeSeconds: 0,
  },
  mutations: {
    SET_ADMOB_ANDROID_ID(state, android) {
      state.adMobIds.android = android
    },
    SET_ADMOB_IOS_ID(state, ios) {
      state.adMobIds.ios = ios
    },
    SET_ADMOB_BANNER_POSITION(state,setting) {
      state.bannerPosition = setting
    },
    SET_ADMOB_BANNER_DISPLAYING(state,setting) {
      state.bannerDisplaying = setting
    },
    SET_ADMOB_INTERSTITIAL_DISPLAYING(state,setting) {
      state.interstitialDisplaying = setting
    },
    SET_ADMOB_REWARD_DISPLAYING(state,setting) {
      state.rewardDisplaying = setting
    },
    GO_AD_FREE_FOR_SECONDS(state, seconds) {
      state.adFreeSeconds = seconds
    }
  },
  actions: {
    setAdMobIds({ commit }, { android, ios }) {
      if (typeof cordova != 'undefined') {
        if (android) commit('SET_ADMOB_ANDROID_ID', android)
        if (ios) commit =('SET_ADMOB_IOS_ID', ios)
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

    addEventListener({ commit }, { name, handler }) {

    },

    showBanner({ state, commit }, position = bottom) {
      if (state.adFreeSeconds == 0) {
        return admob.banner.show({
          id: {
            ios: state.adMobIds.ios.banner,
            android: state.adMobIds.android.banner,
          },
          position
        })
      } else {
        console.log("We have gone ad-free!")
        return Promise.reject(new Error("We have gone ad-free"))
      }
    },

    hideBanner({ state, commit }) {
      const isAndroid = /(android)/i.test(navigator.userAgent)
      const platform = isAndroid ? 'android' : 'ios'
      return admob.banner.hide(state.adMobIds[platform].banner)
    },

    showInterstitial({ state, commit }) {
      return admob.interstitial.load({
        id: {
          ios: state.adMobIds.ios.interstitial,
          android: state.adMobIds.android.interstitial,
        }
      }).then(() => {
        admob.interstitial.show()
      })
    },

    prepareReward({ state, commit }) {
      return admob.rewardVideo.load({
        id: {
          ios: state.adMobIds.ios.reward,
          android: state.adMobIds.android.reward,
        }
      })
    },

    showReward({ state, commit }) {
      return admob.rewardVideo.show()
    },

    goAdFreeFor({ state, commit }, { days, hours, minutes, seconds }) {
      if (state.adFreeSeconds == 0) {
        if (days) {
          seconds = days * 86400
        } else if (hours) {
          seconds  hours * 3600
        } else if (minutes) {
          seconds = minutes * 60
        }
        commit('GO_AD_FREE_FOR_SECONDS', seconds)
      } else {
        throw new Error("Ad-free reward does not stack!")
      }
    }

  },
  getters: {
    adFree:(state) => state.adFree > 0
  }
}

export default store
