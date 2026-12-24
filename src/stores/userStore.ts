import { defineStore } from 'pinia';
import { currentSessionEpoch } from 'src/services/session';
import type { AxiosError } from 'axios';
import type { ErrorResponse } from 'src/types/interfaces';
import type { User, Uuid } from 'src/types/models';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router';
import { hex } from 'src/utils/random';
import { enqueue } from 'src/services/syncQueue';
import { cacheBelongsTo } from 'src/services/ownedCache';
import { useAuthStore, SessionEndedError } from './authStore';
import { useSyncStore } from './syncStore';
import { useSettingsStore } from './settingsStore';
import { useTransactionsStore } from './transactionsStore';

type UserProp = keyof User;

// The profile save waiting for its delay, and the user who made it.
let pendingSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSaveOwner: string | undefined;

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
      // The stored user is shown only when the cache belongs to the signed-in user (see appStore).
      // Without a stored user, /me still confirms the session and loads the user.
      if (authStore.isAuthenticated) {
        if (user) this.user = user;
        this.getCurrentUser().then(() => {
          useSettingsStore().fetchSettings().then((settings) => {
            if (settings.defaultAccount && settings.defaultAccount !== '') {
              // go to default account
              Router.replace(`/app/accounts/${settings.defaultAccount}`);
            }
          });
        }).catch(() => { /* the sign-in view handles a session that cannot be confirmed */ });
      }
    },

    async getCurrentUser() {
      const syncStore = useSyncStore();
      const epoch = currentSessionEpoch();
      if (!syncStore.isOnline) {
        // Offline: the stored user, only for the session's confirmed user (see storedUserForSession).
        return this.storedUserForSession();
      }

      try {
        // A session that ended while this was in flight is rejected by the API client.
        const { data } = await api.get('/me');
        if (!data) {
          return null;
        }
        const auth = useAuthStore();
        // Other tabs learn the identity first; then the cache is purged or claimed for it.
        if (epoch !== currentSessionEpoch()) return null;
        auth.confirmSessionUser(data.id);
        await auth.claimCache(data.id);
        if (epoch !== currentSessionEpoch()) return null;
        useTransactionsStore().fetchTransactionNames();
        this.user = data;
        Storage.setJSON('user', data);
        // Changes this user queued offline are sent now that the user is signed in again.
        useSyncStore().flushPendingOps().catch(() => { /* retried on the next online event */ });
        return data;
      } catch (e) {
        if (e instanceof SessionEndedError) return null;
        const { response } = e as AxiosError<ErrorResponse>;
        if (response) {
          console.warn(
            `HTTP Error ${response.status} ${response.statusText}`
          );
          throw response.data.message;
        } else {
          // Network error: the stored user, if the session allows it; otherwise there is no user.
          const stored = await this.storedUserForSession();
          if (stored) return stored;
          throw e;
        }
      }
    },

    /**
     * The stored user is shown only when /me confirmed this session's user, the stored user is the
     * same user, and the cache on this device belongs to them. A sign-in whose /me has not answered
     * reads no cache at all (BAL-51).
     */
    async storedUserForSession(): Promise<User | null> {
      const owner = useAuthStore().sessionUserId;
      if (!owner) return null;
      if (this.user?.id === owner) return this.user;
      const stored = Storage.getJSON<User>('user');
      if (!stored || stored.id !== owner) return null;
      if (!(await cacheBelongsTo(owner))) return null;
      this.user = stored;
      return stored;
    },

    saveUserValue({ key, value }: { key: string; value: unknown }) {
      const currentUser = { ...this.user } as User;
      if (currentUser[key as UserProp] !== value) {
        (this.user as unknown as Record<string, unknown>)[key] = value;
        this.queueSaveUserValue({ key, value });
      }
    },

    queueSaveUserValue({ key, value }: { key: string; value: unknown }) {
      const owner = useAuthStore().sessionUserId ?? undefined;
      if (this.saveProps.length > 0 && pendingSaveOwner !== owner) {
        // Changes by another user are never merged into this save.
        this.cancelQueuedSave();
      }
      pendingSaveOwner = owner;
      const stateHex = hex();
      this.saveProps.push({ [key]: value } as Partial<SaveProps>);
      this.saveState = stateHex;
      if (pendingSaveTimer) clearTimeout(pendingSaveTimer);
      pendingSaveTimer = setTimeout(async () => {
        pendingSaveTimer = null;
        if (this.saveState !== stateHex) return;
        const saveOwner = pendingSaveOwner;
        const userData = this.takePendingSave();

        const syncStore = useSyncStore();
        const sessionUser = useAuthStore().sessionUserId;
        if (syncStore.isOnline && saveOwner && sessionUser === saveOwner) {
          try {
            const response = await api.patch('/me', userData);
            // Store the answer only if it is this user's and the session is still theirs.
            if (response.data && response.data.id === saveOwner && useAuthStore().sessionUserId === saveOwner) {
              Storage.setJSON('user', response.data);
              this.user = response.data;
            }
          } catch (e) {
            if (!(e as AxiosError).response) {
              await enqueue({ method: 'PUT', url: '/me', body: userData }, saveOwner);
              syncStore.updatePendingOpsCount();
            }
          }
        } else {
          await enqueue({ method: 'PUT', url: '/me', body: userData }, saveOwner);
          syncStore.updatePendingOpsCount();
        }
      }, this.saveDelayMs);
    },

    // Sign-out: a save still waiting is queued under the user who made it, not sent with the next session.
    async cancelQueuedSave() {
      if (pendingSaveTimer) clearTimeout(pendingSaveTimer);
      pendingSaveTimer = null;
      if (this.saveProps.length === 0) return;
      const owner = pendingSaveOwner;
      const userData = this.takePendingSave();
      await enqueue({ method: 'PUT', url: '/me', body: userData }, owner);
      useSyncStore().updatePendingOpsCount();
    },

    takePendingSave(): Partial<User> {
      const userData: Partial<User> = {};
      this.saveProps.forEach((prop) => {
        Object.keys(prop).forEach((k) => {
          userData[k as keyof SaveProps] = prop[k as keyof SaveProps];
        });
      });
      this.saveState = null;
      this.saveProps = [];
      return userData;
    }
  }
});
