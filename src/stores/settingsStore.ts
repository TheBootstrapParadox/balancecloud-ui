import { defineStore } from 'pinia';
import { Dark } from 'src/ui/dark';
import type { AxiosError } from 'axios';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import { db } from 'src/services/localDb';
import { enqueue } from 'src/services/syncQueue';
import { useSyncStore } from './syncStore';
import { useAuthStore, currentSessionEpoch } from './authStore';

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    settings: {} as Record<string, unknown>,
    whatsNewAppVersion: null as string | null
  }),

  getters: {
    setting: (state) => (key: string) => state.settings[key],
    defaultAccount: (state) => state.settings.defaultAccount,
    latestWhatsNewVersionCheck: (state) => state.whatsNewAppVersion
  },

  actions: {
    handleDarkTheme() {
      if (this.settings.darkTheme === 'System') {
        Dark.set('auto');
        return;
      }
      Dark.set(this.settings.darkTheme === 'Dark');
    },

    async fetchSettings(force = false) {
      let data: Record<string, unknown> | undefined;
      const epoch = currentSessionEpoch();

      if (!force) {
        const entry = await db.keyValue.get('settings');
        if (entry) {
          data = entry.value as Record<string, unknown>;
        } else if (Storage.has('settings')) {
          data = Storage.getJSON('settings') as Record<string, unknown>;
        }
        // The session ended while the cache was read: these settings are not applied.
        if (epoch !== currentSessionEpoch()) return {};
      }

      if (!data) {
        try {
          const response = await api.get('/settings');
          data = response.data;
        } catch (e) {
          if (epoch !== currentSessionEpoch()) return {};
          const entry = await db.keyValue.get('settings');
          if (entry) {
            data = entry.value as Record<string, unknown>;
          } else if (Storage.has('settings')) {
            data = Storage.getJSON('settings') as Record<string, unknown>;
          }
          if (!data) throw e;
        }
      }

      for (const key in data) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
          let value = data[key];
          if (key === 'showFuture') {
            value = Boolean(Number(value));
          }
          this.settings[key] = value;
        }
      }

      await db.keyValue.put({ key: 'settings', value: JSON.parse(JSON.stringify(this.settings)) });
      this.handleDarkTheme();
      return data;
    },

    async saveSetting(key: string, value: unknown) {
      // The user who makes the change owns it, whatever happens while the request is in flight.
      const owner = useAuthStore().sessionUserId ?? undefined;
      this.settings[key] = value;
      await db.keyValue.put({ key: 'settings', value: { ...this.settings, [key]: value } });

      const syncStore = useSyncStore();
      if (syncStore.isOnline) {
        try {
          await api.post(`/settings/${key}`, { value });
        } catch (e) {
          if (!(e as AxiosError).response) {
            await enqueue({ method: 'POST', url: `/settings/${key}`, body: { value } }, owner);
            syncStore.updatePendingOpsCount();
          } else {
            throw e;
          }
        }
      } else {
        await enqueue({ method: 'POST', url: `/settings/${key}`, body: { value } }, owner);
        syncStore.updatePendingOpsCount();
      }
    },

    saveWhatsNewAppVersion(version: string) {
      this.whatsNewAppVersion = version;
    }
  }
});
