// Refactor for Admobplus
import Storage from 'src/utils/storage'
import { Platform } from 'quasar'

const bottom = 'bottom'
const interstitialThreshold = 20
const unsupportedPlatformErrorMessage = 'This platform is not ad-supported'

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
    }
  },
  actions: {
    setAdMobIds({ commit }, { android, ios }) {
      if (!Platform.is.cordova) return console.warn('action:setAdMobIds')
      if (android) commit('SET_ADMOB_ANDROID_ID', android)
      if (ios) commit('SET_ADMOB_IOS_ID', ios)
    },

    disableAds(ctx) {
      // console.log(`Ad-free until ${ctx.getters.rewardExpiry}`)
      // commit('SET_ADMOB_BANNER_CREATED',false)
      // commit('SET_ADMOB_BANNER_DISPLAYING',false)
      // commit('SET_ADMOB_INTERSTITIAL_CREATED',false)
      // commit('SET_ADMOB_INTERSTITIAL_DISPLAYING',false)
      // commit('SET_ADMOB_REWARD_CREATED',false)
      // commit('SET_ADMOB_REWARD_DISPLAYING',false)
    },

    showBanner({ getters, state }, position = bottom) {
      if (!Platform.is.cordova) return Promise.reject(/*console.warn('action:showBanner')*/)

      if (getters.rewardExpired) {
        return admob.banner.show({
          id: {
            ios: state.adMobIds.ios.banner,
            android: state.adMobIds.android.banner,
          },
          position
        })
      }

      return Promise.reject(/*new Error(`Ad-free until ` + getters.rewardExpiry)*/)
    },

    hideBanner({ state }) {
      if (!Platform.is.cordova) return Promise.reject(/*console.warn('action:hideBanner')*/)

      const platform = Platform.is.android ? 'android' : 'ios'
      return admob.banner.hide(state.adMobIds[platform].banner)
    },

    showInterstitial({ getters, state }) {
      if (!Platform.is.cordova) return Promise.reject(/*console.warn('action:showInterstitial')*/)
      
      if (getters.rewardExpired) {
        const ios = state.adMobIds.ios.interstitial
        const android = state.adMobIds.android.interstitial
        return admob.interstitial.load({ id: { ios, android } })
        .then(() => {
          admob.interstitial.show()
        })
        .catch(() => {
          console.error(`interstitial not shown`)
        })
      }

      return Promise.reject(new Error(`Ad-free until ` + getters.rewardExpiry))
    },

    showInterstitialIfAtFive({ dispatch }) {
      if (!Platform.is.cordova) return Promise.reject(/*console.warn('action:showInterstitialIfAtThreshold')*/)

      return new Promise((resolve, reject) => {
        try {
          let interstitialCount = Number(Storage.get('interstitialCount'))
          interstitialCount++
          Storage.set('interstitialCount', interstitialCount)
          if (interstitialCount % interstitialThreshold == 0) {
            dispatch('showInterstitial')
          }
          resolve()
        } catch(e) {
          console.error(e)
          reject()
        }
      })
    },

    prepareReward({ state }) {
      if (!Platform.is.cordova) return Promise.reject(/*console.warn('action:prepareReward')*/)
      const ios = state.adMobIds.ios.reward
      const android = state.adMobIds.android.reward
      return admob.rewardVideo.load({ id: { ios, android } })
    },

    showReward() {
      if (!Platform.is.cordova) return Promise.reject(/*console.warn('action:showReward')*/)
      return admob.rewardVideo.show()
    },

    goAdFreeFor({ dispatch }, { days, hours, minutes, seconds }) {
      if (days) seconds = days * 86400
      else if (hours) seconds = hours * 3600
      else if (minutes) seconds = minutes * 60
      
      dispatch('setReward', {
        expiresAt: new Date().valueOf() + seconds
      })
    }
  }
}

export default store