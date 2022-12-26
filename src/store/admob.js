/* eslint-disable consistent-return */
// Refactor for Admobplus
import Storage from 'src/utils/storage';
import { Platform } from 'quasar';

const defaultPosition = 'bottom';
const interstitialThreshold = 15;
// eslint-disable-next-line no-unused-vars
const unsupportedPlatformErrorMessage = 'This platform is not ad-supported';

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
      },
    },
    adObject: {
      banner: null,
      interstitial: null,
      reward: null,
    },

    bannerDisplaying: false,
    bannerPosition: 0,
    interstitialDisplaying: false,
    rewardDisplaying: false,
  },
  mutations: {
    SET_ADMOB_ANDROID_ID(state, android) {
      state.adMobIds.android = android;
    },
    SET_ADMOB_IOS_ID(state, ios) {
      state.adMobIds.ios = ios;
    },
    SET_ADMOB_BANNER_POSITION(state, setting) {
      state.bannerPosition = setting;
    },
    SET_ADMOB_BANNER_DISPLAYING(state, setting) {
      state.bannerDisplaying = setting;
    },
    SET_ADMOB_INTERSTITIAL_DISPLAYING(state, setting) {
      state.interstitialDisplaying = setting;
    },
    SET_ADMOB_REWARD_DISPLAYING(state, setting) {
      state.rewardDisplaying = setting;
    },
    SET_ADMOB_AD(state, { type, ad }) {
      if (!['banner', 'interstitial', 'reward'].includes(type)) throw new Error("Type must be 'banner', 'interstitial', or 'reward'");
      state.adObject[type] = ad;
    },
  },
  actions: {
    initializeAdmob() {
      return admob.start();
    },
    setAdMobIds({ commit }, { android, ios }) {
      if (!Platform.is.cordova) return console.warn('action:setAdMobIds');
      if (android) commit('SET_ADMOB_ANDROID_ID', android);
      if (ios) commit('SET_ADMOB_IOS_ID', ios);
    },

    disableAds({ getters, commit }) {
      console.debug(`Ad-free until ${getters.rewardExpiry}`);
      commit('SET_ADMOB_BANNER_CREATED', false);
      commit('SET_ADMOB_BANNER_DISPLAYING', false);
      commit('SET_ADMOB_INTERSTITIAL_CREATED', false);
      commit('SET_ADMOB_INTERSTITIAL_DISPLAYING', false);
      commit('SET_ADMOB_REWARD_CREATED', false);
      commit('SET_ADMOB_REWARD_DISPLAYING', false);
    },

    setNpa({ getters }, adOptions) {
      if (getters.trackingPermission) {
        return adOptions;
      }
      const updatedAdOptions = Object.assign(adOptions, { npa: '1' });
      return updatedAdOptions;
    },

    async prepareBanner({
      getters, state, dispatch, commit,
    }, position = defaultPosition) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      if (!state.adObject.banner) {
        console.debug('Preparing a Banner Ad');
        const platform = Platform.is.android ? 'android' : 'ios';
        const opts = await dispatch('setNpa', {
          adUnitId: state.adMobIds[platform].banner,
          position,
        });
        const banner = new admob.BannerAd(opts);
        commit('SET_ADMOB_AD', { type: 'banner', ad: banner });
        return banner;
      }
      return state.adObject.banner.load();
    },

    async prepareInterstitial({
      getters, state, dispatch, commit,
    }) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      if (!state.adObject.interstitial) {
        console.debug('Preparing an Interstitial Ad');
        const platform = Platform.is.android ? 'android' : 'ios';
        const interstitial = new admob.InterstitialAd(await dispatch('setNpa', {
          adUnitId: state.adMobIds[platform].interstitial,
        }));
        commit('SET_ADMOB_AD', { type: 'interstitial', ad: interstitial });
        await interstitial.load();
      } else {
        return state.adObject.interstitial.load();
      }
    },

    async prepareReward({
      getters, state, dispatch, commit,
    }) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      if (state.adObject.reward) return state.adObject.reward.load();
      console.debug('Preparing a Reward Ad');
      const platform = Platform.is.android ? 'android' : 'ios';
      const reward = new admob.RewardedAd(await dispatch('setNpa', {
        adUnitId: state.adMobIds[platform].reward,
        serverSideVerification: {
          customData: JSON.stringify(platform),
          userId: getters.currentUser.id,
        },
      }));
      commit('SET_ADMOB_AD', { type: 'reward', ad: reward });
      return reward.load();
    },

    async removeAdUnit({ commit }, unitType) {
      if (!['banner', 'interstitial', 'reward'].includes(unitType)) {
        throw new Error("Type must be 'banner', 'interstitial', or 'reward'");
      }
      commit('SET_ADMOB_ID', { type: unitType, ad: null });
    },

    async showBanner({
      getters, state, dispatch, commit,
    }, position = defaultPosition) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      if (!state.adObject.banner) {
        console.debug('Preparing a Banner Ad');
        const platform = Platform.is.android ? 'android' : 'ios';
        const opts = await dispatch('setNpa', {
          adUnitId: state.adMobIds[platform].banner,
          position,
        });
        const banner = new admob.BannerAd(opts);

        commit('SET_ADMOB_AD', { type: 'banner', ad: banner });
        await banner.load();
        return banner.show();
      }
      console.debug('Showing a Banner Ad');
      await state.adObject.banner.load();
      return state.adObject.banner.show();
    },

    async hideBanner({ state, getters }) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      return state.adObject.banner.hide();
    },

    async showInterstitial({
      getters, state, dispatch, commit,
    }) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      if (!state.adObject.interstitial) {
        console.debug('Preparing an Interstitial Ad');
        const platform = Platform.is.android ? 'android' : 'ios';
        const interstitial = new admob.InterstitialAd(await dispatch('setNpa', {
          adUnitId: state.adMobIds[platform].interstitial,
        }));
        commit('SET_ADMOB_AD', { type: 'interstitial', ad: interstitial });
        await interstitial.load();
      }
      console.debug('Showing an Interstitial Ad');
      return state.adObject.interstitial.show();
    },

    async showInterstitialIfAtThreshold({ getters, dispatch }) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      try {
        let interstitialCount = Number(Storage.get('interstitialCount'));
        interstitialCount++;
        Storage.set('interstitialCount', interstitialCount);
        if (interstitialCount % interstitialThreshold === 0) {
          return dispatch('showInterstitial');
        }
      } catch (e) {
        console.error(e);
      }
    },

    async showReward({ getters, state }) {
      if (!Platform.is.cordova) return;
      if (!getters.rewardExpired) throw new Error(`Ad-free until ${getters.rewardExpiry}`);
      console.debug('Showing a Reward Ad');
      return state.adObject.reward.show();
    },

    goAdFreeFor({ dispatch }, {
      days, hours, minutes, seconds,
    }) {
      if (days) seconds = days * 86400;
      else if (hours) seconds = hours * 3600;
      else if (minutes) seconds = minutes * 60;

      dispatch('setReward', {
        expiresAt: new Date().valueOf() + seconds,
      });
    },
  },
};

export default store;
