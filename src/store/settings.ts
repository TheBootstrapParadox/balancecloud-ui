import type { Module } from 'vuex';
import { Dark } from 'quasar';

import type { AxiosError } from 'axios';
import api from 'src/api/index';
import type { SettingsState } from 'src/store/interfaces';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';
import { enqueue } from 'src/services/syncQueue';

const store: Module<SettingsState, unknown> = {
  state: (): SettingsState => ({
    settings: {},
    whatsNewAppVersion: null
  }),
  mutations: {
    SAVE_SETTING(state, { key, value }) {
      state.settings[key] = value;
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
    async fetchSettings({ commit, dispatch, state }, force) {
      let data;
      force = !!force;
      if (!force) {
        // Try IndexedDB first (local-first)
        const entry = await db.keyValue.get('settings');
        if (entry) {
          data = entry.value;
        } else if (Storage.has('settings')) {
          // Fall back to localStorage for existing users during migration
          data = Storage.getJSON('settings');
        }
      }
      if (!data) {
        try {
          const response = await api.get('/settings');
          data = response.data;
        } catch (e) {
          // Offline or network error: fall back to any local data we can find
          const entry = await db.keyValue.get('settings');
          if (entry) {
            data = entry.value;
          } else if (Storage.has('settings')) {
            data = Storage.getJSON('settings');
          }
          if (!data) throw e;
        }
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
      /* eslint-enable no-restricted-syntax */
      // Persist current settings to IndexedDB
      await db.keyValue.put({ key: 'settings', value: JSON.parse(JSON.stringify(state.settings)) });
      dispatch('handleDarkTheme');
      return data;
    },

    async saveSetting({
      commit, state, dispatch, getters
    }, { key, value }) {
      // Optimistically update local state first
      commit('SAVE_SETTING', { key, value });
      await db.keyValue.put({ key: 'settings', value: { ...state.settings, [key]: value } });

      if (getters.isOnline) {
        try {
          await api.post(`/settings/${key}`, {
            value
          });
        } catch (e) {
          if (!(e as AxiosError).response) {
            // Network failure: enqueue for later sync
            await enqueue({ method: 'POST', url: `/settings/${key}`, body: { value } });
            dispatch('updatePendingOpsCount');
          } else {
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'POST', url: `/settings/${key}`, body: { value } });
        dispatch('updatePendingOpsCount');
      }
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
