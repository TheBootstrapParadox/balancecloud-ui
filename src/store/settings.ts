import type { Module } from 'vuex';
import { Dark } from 'quasar';

import api from 'src/api/index';
import type { SettingsState } from 'src/store/interfaces';
import Storage from 'src/utils/storage';

const store: Module<SettingsState, unknown> = {
  state: (): SettingsState => ({
    settings: {},
    whatsNewAppVersion: null
  }),
  mutations: {
    SAVE_SETTING(state, { key, value }) {
      state.settings[key] = value;
      Storage.setJSON('settings', state.settings);
    },
    SAVE_APP_VERSION_FROM_WHATS_NEW(state, version) {
      state.whatsNewAppVersion = version;
    }
  },
  actions: {
    handleDarkTheme({ state }) {
      if (state.settings.darkTheme === 'System') {
        Dark.set('auto');
        return;
      }
      Dark.set(state.settings.darkTheme === 'Dark');
    },
    async fetchSettings({ commit, dispatch }, force) {
      let data;
      force = !!force;
      if (!force && Storage.has('settings')) {
        data = Storage.getJSON('settings');
      } else {
        const response = await api.get('/settings');
        data = response.data;
      }
      /* eslint-disable no-restricted-syntax */
      for (const v in data) {
        if (v in data) {
          let datavalue;
          switch (v) {
            case 'showFuture':
              datavalue = Boolean(Number(data[v]));
              break;
            default:
              datavalue = data[v];
              break;
          }
          const setting = {
            key: v,
            value: datavalue
          };
          commit('SAVE_SETTING', setting);
        }
      }
      dispatch('handleDarkTheme');
      return data;
    },

    async saveSetting({ commit }, { key, value }) {
      await api.post(`/settings/${key}`, {
        value
      });
      commit('SAVE_SETTING', { key, value });
    },

    saveWhatsNewAppVersion({ commit }, version) {
      commit('SAVE_APP_VERSION_FROM_WHATS_NEW', version);
    }
  },
  getters: {
    settings: (state) => state.settings,
    setting: (state) => (index: string) => state.settings[index],
    defaultAccount: (state) => state.settings.defaultAccount,
    latestWhatsNewVersionCheck: ({ whatsNewAppVersion }) => whatsNewAppVersion
  }
};

export default store;
