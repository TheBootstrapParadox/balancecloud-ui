import { defineStore } from 'pinia';
import type { AxiosError } from 'axios';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router/index';
import parseJwt from 'src/utils/jwt';
import type { ErrorResponse } from 'src/types/interfaces';
import { db } from 'src/services/localDb';
import { useUserStore } from './userStore';
import { useAccountsStore } from './accountsStore';
import { useTransactionsStore } from './transactionsStore';
import { useSettingsStore } from './settingsStore';
import { useRecurringTransactionsStore } from './recurringTransactionsStore';
import { useSyncStore } from './syncStore';

// TODO: Move this configuration
const COUNTDOWN_TIMEOUT = 30;
const COUNTDOWN_REFRESH = 120;
const SCOPE = 'me';

// The server definitively refused the refresh token. Only this error signs the user out.
export class RefreshRefusedError extends RangeError {}

// One refresh at a time: requests that fail together share it.
let inFlightRefresh: Promise<void> | null = null;

// Bumped on every sign-in and sign-out. Work that started in an older session
// must not write tokens into, or be retried in, a newer one.
let sessionGeneration = 0;
export const currentSessionGeneration = () => sessionGeneration;

class SessionChangedError extends Error {}

async function requestOauthToken(tokenRequestData: Record<string, string>, refresh = false) {
  try {
    const { data } = await api.post(
      `${import.meta.env.VITE_API_HOST}/oauth/token`,
      tokenRequestData
    );
    return data;
  } catch (e) {
    const { response } = <AxiosError<ErrorResponse>>e;
    if (!response) {
      // Network error: no HTTP response was received at all
      throw new Error('An unexpected error has occurred. Please try again.');
    }
    console.warn(`HTTP Error ${response.status} ${response.statusText}`);
    if (
      refresh
      && (response.status === 401 || (response.status === 400 && response.data?.error === 'invalid_grant'))
    ) {
      throw new RefreshRefusedError('Your username and/or password is incorrect.');
    }
    if (
      response.data?.error === 'invalid_grant'
      || response.data?.code === 10
      || response.data?.status === 401
    ) {
      throw new RangeError('Your username and/or password is incorrect.');
    } else if (response.data?.message) {
      throw new Error(response.data.message);
    } else {
      throw new Error('An unexpected error has occurred. Please try again.');
    }
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    timeoutCountdown: null as ReturnType<typeof setTimeout> | null,
    // The user the current session belongs to. Set once /me has answered for that session.
    sessionUserId: null as string | null,
    accessToken: null as string | null,
    refreshToken: null as string | null,
    expiresIn: null as number | null
  }),

  getters: {
    isAuthenticated: (state) => state.accessToken != null
  },

  actions: {
    async fetchStoredToken(force = false) {
      // See if we need to refresh
      const token = parseJwt(this.accessToken);
      const isExpired = token
        ? new Date(token.payload.exp * 1000) < new Date()
        : true;
      (window as unknown as { token: Record<string, string> }).token = token;
      if (!isExpired && !force) return;

      // Try IndexedDB first, then fall back to localStorage for migration
      const storedEntry = await db.keyValue.get('refreshToken');
      const refreshToken = (storedEntry?.value as string) || Storage.get<string>('refreshToken');
      if (refreshToken) {
        this.refreshToken = refreshToken;
        try {
          await this.refreshOauthToken();
        } catch (e) {
          if (e instanceof RefreshRefusedError) {
            console.debug('Stored token no longer valid');
            this.logout();
          } else {
            console.warn('Could not refresh the stored token; keeping the session');
          }
        }
      }
    },

    countDownTokenExpiry() {
      const timeoutCountdown = setTimeout(() => {
        this.expiresIn = (this.expiresIn ?? 0) - COUNTDOWN_TIMEOUT;
        if (this.expiresIn < COUNTDOWN_REFRESH) {
          this.pauseCountdownExpiry();
          this.refreshOauthToken();
        } else {
          this.countDownTokenExpiry();
        }
      }, COUNTDOWN_TIMEOUT * 1000);
      this.timeoutCountdown = timeoutCountdown;
    },

    pauseCountdownExpiry() {
      clearTimeout(this.timeoutCountdown as ReturnType<typeof setTimeout>);
      this.timeoutCountdown = null;
    },

    async getOauthToken(credentials: { username: string; password: string }) {
      const { username, password } = credentials;
      const generation = ++sessionGeneration;
      this.sessionUserId = null;
      const data = await requestOauthToken({
        client_id: import.meta.env.VITE_CLIENT_ID,
        grant_type: 'password',
        scope: SCOPE,
        username,
        password
      });
      if (generation !== sessionGeneration) {
        throw new SessionChangedError('The session changed during sign-in.');
      }

      await this.setAuthTokens(data, generation);
      (window as unknown as { token: Record<string, string> }).token = JSON.parse(atob(data.accessToken.split('.')[1]));
      await this.getSelf();
    },

    refreshOauthToken() {
      if (!inFlightRefresh) {
        const generation = sessionGeneration;
        const refresh: Promise<void> = (async () => {
          const data = await requestOauthToken({
            grant_type: 'refresh_token',
            refresh_token: this.refreshToken,
            client_id: import.meta.env.VITE_CLIENT_ID,
            scope: SCOPE
          }, true);
          if (generation !== sessionGeneration) {
            // Signed out or in again while this was in flight: drop the old tokens.
            throw new SessionChangedError('The session changed during the refresh.');
          }
          await this.setAuthTokens(data, generation);
        })().finally(() => {
          if (inFlightRefresh === refresh) inFlightRefresh = null;
        });
        inFlightRefresh = refresh;
      }
      return inFlightRefresh;
    },

    async setAuthTokens(
      data: { accessToken: string; refreshToken: string; expiresIn: number },
      generation: number = sessionGeneration
    ) {
      if (!data) {
        throw new Error('An unexpected error occurred after sign-in.');
      }
      if (generation !== sessionGeneration) {
        throw new SessionChangedError('The session changed before the tokens were saved.');
      }

      // Install the tokens under a new generation, so work started with the old
      // tokens (such as a refresh still in flight) can no longer write over them.
      sessionGeneration += 1;
      const installed = sessionGeneration;
      inFlightRefresh = null;
      this.accessToken = data.accessToken;
      this.refreshToken = data.refreshToken;
      this.expiresIn = data.expiresIn;
      // Memory and localStorage are written before the first await, so a sign-out
      // cannot run between the check above and these writes.
      Storage.set('accessToken', data.accessToken);
      Storage.set('refreshToken', data.refreshToken);
      if (this.sessionUserId) {
        // Keep the confirmed identity with the token it belongs to, so it survives a reload.
        Storage.setJSON('sessionUser', { id: this.sessionUserId, accessToken: data.accessToken });
      }
      this.pauseCountdownExpiry();
      this.countDownTokenExpiry();

      // Persist tokens to IndexedDB (primary); localStorage is the migration fallback.
      await db.keyValue.put({ key: 'accessToken', value: data.accessToken });
      await db.keyValue.put({ key: 'refreshToken', value: data.refreshToken });
      if (installed !== sessionGeneration) {
        // Signed out while the tokens were being saved: remove what was just written.
        await db.keyValue.delete('accessToken');
        await db.keyValue.delete('refreshToken');
        throw new SessionChangedError('The session changed while the tokens were saved.');
      }
    },

    // Records the user that /me confirmed for the current token. Only that token's session is theirs.
    confirmSessionUser(id: string) {
      if (!id || !this.accessToken) return;
      this.sessionUserId = id;
      Storage.setJSON('sessionUser', { id, accessToken: this.accessToken });
    },

    // On start-up, the stored token's user is the one that was confirmed with that same token.
    restoreSessionUser() {
      const stored = Storage.getJSON<{ id?: string; accessToken?: string } | null>('sessionUser');
      // The stored token is the one the identity was confirmed with; memory may hold another.
      const token = Storage.get<string>('accessToken');
      this.sessionUserId = stored?.id && token && stored.accessToken === token ? stored.id : null;
    },

    async getSelf() {
      const userStore = useUserStore();
      const accountsStore = useAccountsStore();
      const transactionsStore = useTransactionsStore();
      await userStore.getCurrentUser();
      await accountsStore.getAccounts(true);
      transactionsStore.fetchTransactionNames();
    },

    async authenticate(accessToken: string) {
      const generation = ++sessionGeneration;
      this.sessionUserId = null;
      try {
        const { data } = await api.post('/authenticate', {
          token: accessToken
        });
        if (!data) {
          throw new Error(
            'An unexpected error occurred during authentication.'
          );
        }
        if (generation !== sessionGeneration) {
          throw new SessionChangedError('The session changed during authentication.');
        }
        sessionGeneration += 1;
        const installed = sessionGeneration;
        Storage.set('accessToken', data.accessToken);
        this.accessToken = data.accessToken;
        await db.keyValue.put({ key: 'accessToken', value: data.accessToken });
        if (installed !== sessionGeneration) {
          await db.keyValue.delete('accessToken');
          throw new SessionChangedError('The session changed while the token was saved.');
        }
        useUserStore().getCurrentUser();
        return data.accessToken;
      } catch (e) {
        const exception = <AxiosError<ErrorResponse>>e;
        if (exception.response) {
          console.warn(
            `HTTP Error ${exception.response.status} ${exception.response.statusText}`
          );
          throw exception.response.data.message;
        } else {
          throw e;
        }
      }
    },

    async registerUser(form: unknown) {
      const response = await api.post('/register', form);
      return response.data;
    },

    // Ends this tab's session without touching storage, which another tab has already handled.
    dropSession() {
      sessionGeneration += 1;
      inFlightRefresh = null;
      this.pauseCountdownExpiry();
      this.sessionUserId = null;
      this.accessToken = null;
      this.refreshToken = null;
      this.expiresIn = null;
      useUserStore().user = null;
      useAccountsStore().accounts = [];
      useAccountsStore().transactionsByAccount = [];
      useTransactionsStore().transactionNames = [];
      useSettingsStore().settings = {};
      useRecurringTransactionsStore().recurringTransactions = [];
      useSyncStore().updatePendingOpsCount();
      Router.replace('/signin');
    },

    // Another tab signing out, or signing in as another user, ends this tab's session too.
    // A refresh by the same user in another tab keeps it.
    watchOtherTabs() {
      const onStorage = (event: StorageEvent) => {
        if (event.storageArea !== window.localStorage) return;
        if (event.key !== 'accessToken' && event.key !== 'sessionUser') return;
        if (!this.accessToken && !this.sessionUserId) return;
        const signedOut = !Storage.has('accessToken');
        const stored = Storage.getJSON<{ id?: string } | null>('sessionUser');
        const switched = Boolean(stored?.id) && Boolean(this.sessionUserId)
          && stored?.id !== this.sessionUserId;
        if (signedOut || switched) this.dropSession();
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },

    async logout() {
      sessionGeneration += 1;
      inFlightRefresh = null;
      this.pauseCountdownExpiry();
      this.sessionUserId = null;
      this.accessToken = null;
      this.refreshToken = null;
      useUserStore().user = null;
      useAccountsStore().accounts = [];

      Storage.remove('accessToken');
      Storage.remove('refreshToken');
      Storage.remove('user');
      Storage.remove('settings');
      Storage.remove('sessionUser');

      // A profile save still waiting is queued under the user who made it. A failure here
      // must not stop the sign-out.
      try {
        await useUserStore().cancelQueuedSave();
      } catch (e) {
        console.warn('A waiting profile save could not be kept', e);
      }

      // Clear the cached data on sign-out. Queued changes are kept: they belong to the
      // user who made them and are sent when that user signs in again.
      await db.accounts.clear();
      await db.transactions.clear();
      await db.transactionNames.clear();
      await db.keyValue.clear();
      useAccountsStore().transactionsByAccount = [];
      useTransactionsStore().transactionNames = [];
      useSettingsStore().settings = {};
      useRecurringTransactionsStore().recurringTransactions = [];

      Router.replace('/signin');
    }
  }
});
