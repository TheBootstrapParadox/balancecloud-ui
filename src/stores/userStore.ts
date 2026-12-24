import { defineStore } from 'pinia';
import type { AxiosError } from 'axios';
import type { ErrorResponse } from 'src/types/interfaces';
import type { User, Uuid } from 'src/types/models';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router';
import { hex } from 'src/utils/random';
import { enqueue } from 'src/services/syncQueue';
import { useAuthStore } from './authStore';
import { useSyncStore } from './syncStore';
import { useSettingsStore } from './settingsStore';
import { useTransactionsStore } from './transactionsStore';

type UserProp = keyof User;

interface SaveProps {
  id: Uuid;
  username: string;
  email: string;
  name: string;
}

export const useUserStore = defineStore('user', {
  state: () => ({
    user: null as User | null,
    saveState: null as string | null,
    saveProps: [] as Partial<SaveProps>[],
    saveDelayMs: 1000
  }),

  getters: {
    currentUser: (state) => state.user
  },

  actions: {
    fetchStoredUser() {
      const user = Storage.getJSON<User>('user');
      const authStore = useAuthStore();
      if (user && authStore.isAuthenticated) {
        this.user = user;
        this.getCurrentUser().then(() => {
          useSettingsStore().fetchSettings().then((settings) => {
            if (settings.defaultAccount && settings.defaultAccount !== '') {
              // go to default account
              Router.replace(`/app/accounts/${settings.defaultAccount}`);
            }
          });
        });
      }
    },

    async getCurrentUser() {
      const syncStore = useSyncStore();
      if (!syncStore.isOnline) {
        // Offline: use locally stored user data
        if (this.user) return this.user;
        const stored = Storage.getJSON<User>('user');
        if (stored) {
          this.user = stored;
          return stored;
        }
        return null;
      }

      try {
        const { data } = await api.get('/me');
        if (!data) {
          return null;
        }
        useTransactionsStore().fetchTransactionNames();
        this.user = data;
        Storage.setJSON('user', data);
        // Changes this user queued offline are sent now that the user is signed in again.
        useSyncStore().flushPendingOps().catch(() => { /* retried on the next online event */ });
        return data;
      } catch (e) {
        const { response } = e as AxiosError<ErrorResponse>;
        if (response) {
          console.warn(
            `HTTP Error ${response.status} ${response.statusText}`
          );
          throw response.data.message;
        } else {
          // Network error: fall back to cached user
          if (this.user) return this.user;
          const stored = Storage.getJSON<User>('user');
          if (stored) {
            this.user = stored;
            return stored;
          }
          throw e;
        }
      }
    },

    saveUserValue({ key, value }: { key: string; value: unknown }) {
      const currentUser = { ...this.user } as User;
      if (currentUser[key as UserProp] !== value) {
        (this.user as unknown as Record<string, unknown>)[key] = value;
        this.queueSaveUserValue({ key, value });
      }
    },

    queueSaveUserValue({ key, value }: { key: string; value: unknown }) {
      const stateHex = hex();
      this.saveProps.push({ [key]: value } as Partial<SaveProps>);
      this.saveState = stateHex;
      setTimeout(async () => {
        if (this.saveState === stateHex) {
          const userData: Partial<User> = {};
          this.saveProps.forEach((prop) => {
            Object.keys(prop).forEach((k) => {
              userData[k as keyof SaveProps] = prop[k as keyof SaveProps];
            });
          });

          const syncStore = useSyncStore();
          if (syncStore.isOnline) {
            try {
              const response = await api.patch('/me', userData);
              if (response.data) {
                Storage.setJSON('user', response.data);
                this.user = response.data;
              }
            } catch (e) {
              if (!(e as AxiosError).response) {
                await enqueue({ method: 'PUT', url: '/me', body: userData });
                syncStore.updatePendingOpsCount();
              }
            }
          } else {
            await enqueue({ method: 'PUT', url: '/me', body: userData });
            syncStore.updatePendingOpsCount();
          }

          this.saveState = null;
          this.saveProps = [];
        }
      }, this.saveDelayMs);
    }
  }
});
