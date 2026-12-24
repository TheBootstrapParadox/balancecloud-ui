import { defineStore } from 'pinia';
import type { AxiosError } from 'axios';
import api from 'src/api/index';
import Storage from 'src/utils/storage';
import Router from 'src/router/index';
import parseJwt from 'src/utils/jwt';
import type { ErrorResponse } from 'src/types/interfaces';
import { db } from 'src/services/localDb';
import { CACHE_OWNER } from 'src/services/ownedCache';
import { currentSessionEpoch, endSessionEpoch } from 'src/services/session';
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

// Work that belonged to a session that has ended. Nothing it returns may be stored.
export class SessionEndedError extends Error {}

// One refresh at a time: requests that fail together share it.
let inFlightRefresh: Promise<void> | null = null;

// SESSION EPOCH (see openspec/changes/bal-51-session-teardown/design.md).
// Bumped when a session ends (sign-out, refused refresh, another tab's sign-out or switch)
// and when a sign-in starts. A same-user token refresh does not bump it, so its
// in-flight requests are still accepted. Every request is tagged with the epoch it was sent in.

// TOKEN VERSION. Bumped each time tokens are installed. A refresh that started before an
// install (such as a sign-in) must not write its tokens over the newer ones.
let tokenVersion = 0;

function endSession() {
  endSessionEpoch();
  inFlightRefresh = null;
}

/**
 * Whether a storage event from another tab ends this tab's session. The event decides:
 * the stored value is not read again, so a removal is a sign-out even if another write follows.
 */
export function otherTabEndsSession(
  event: Pick<StorageEvent, 'key' | 'newValue'>,
  mine: { accessToken: string | null; sessionUserId: string | null }
): boolean {
  // Storage cleared in another tab: nothing of this session is left there.
  if (event.key === null) return true;
  if (event.key === 'accessToken') {
    // Signed out in the other tab. A refresh stores a new token instead.
    if (event.newValue === null) return true;
    // Without a confirmed identity, a different token is a different session.
    return !mine.sessionUserId && event.newValue !== mine.accessToken;
  }
  if (event.key === 'sessionUser') {
    if (event.newValue === null) return true;
    let stored: { id?: string; accessToken?: string } | null = null;
    try {
      stored = JSON.parse(event.newValue);
    } catch {
      return true;
    }
    if (!stored?.id) return true;
    if (mine.sessionUserId) return stored.id !== mine.sessionUserId;
    return stored.accessToken !== mine.accessToken;
  }
  return false;
}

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
      endSession();
      // Nothing sent from here on carries an earlier session's token, and no countdown refreshes it.
      this.pauseCountdownExpiry();
      this.accessToken = null;
      this.refreshToken = null;
      this.expiresIn = null;
      const epoch = currentSessionEpoch();
      this.sessionUserId = null;
      const data = await requestOauthToken({
        client_id: import.meta.env.VITE_CLIENT_ID,
        grant_type: 'password',
        scope: SCOPE,
        username,
        password
      });

      await this.setAuthTokens(data, epoch);
      (window as unknown as { token: Record<string, string> }).token = JSON.parse(atob(data.accessToken.split('.')[1]));
      await this.getSelf();
    },

    refreshOauthToken() {
      if (!inFlightRefresh) {
        const epoch = currentSessionEpoch();
        const version = tokenVersion;
        const refresh: Promise<void> = (async () => {
          const data = await requestOauthToken({
            grant_type: 'refresh_token',
            refresh_token: this.refreshToken,
            client_id: import.meta.env.VITE_CLIENT_ID,
            scope: SCOPE
          }, true);
          if (epoch !== currentSessionEpoch() || version !== tokenVersion) {
            // The session ended, or other tokens were installed, while this was in flight.
            throw new SessionEndedError('The session changed during the refresh.');
          }
          await this.setAuthTokens(data, epoch);
        })().finally(() => {
          if (inFlightRefresh === refresh) inFlightRefresh = null;
        });
        inFlightRefresh = refresh;
      }
      return inFlightRefresh;
    },

    async setAuthTokens(
      data: { accessToken: string; refreshToken: string; expiresIn: number },
      epoch: number = currentSessionEpoch()
    ) {
      if (!data) {
        throw new Error('An unexpected error occurred after sign-in.');
      }
      if (epoch !== currentSessionEpoch()) {
        throw new SessionEndedError('The session changed before the tokens were saved.');
      }
      if (this.sessionUserId) {
        // Another tab may have switched or ended the stored session. Its identity decides.
        const stored = Storage.getJSON<{ id?: string } | null>('sessionUser');
        if (stored?.id !== this.sessionUserId) {
          throw new SessionEndedError('The stored session user changed.');
        }
      }

      // Install the tokens. Work started with older tokens (a refresh still in flight)
      // sees the new version and discards its result.
      tokenVersion += 1;
      const installed = tokenVersion;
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
      if (epoch !== currentSessionEpoch() || installed !== tokenVersion) {
        // The session ended while the tokens were being saved: remove what was just written.
        await db.keyValue.delete('accessToken');
        await db.keyValue.delete('refreshToken');
        throw new SessionEndedError('The session changed while the tokens were saved.');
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
      // Compare with the token in memory when there is one (IndexedDB is read first), else with storage.
      const token = this.accessToken ?? Storage.get<string>('accessToken');
      this.sessionUserId = stored?.id && token && stored.accessToken === token ? stored.id : null;
    },

    /**
     * The cached data on this device belongs to one user. When the confirmed user is not that
     * owner, or no user can be confirmed, the cache is purged before anything reads it.
     * Queued changes are never removed here: they belong to the user who made them.
     */
    async claimCache(userId: string | null) {
      const epoch = currentSessionEpoch();
      const owner = (await db.keyValue.get(CACHE_OWNER))?.value ?? null;
      if (userId && owner === userId) return;
      await this.purgeUserData();
      if (userId && epoch === currentSessionEpoch()) {
        // Set after the purge. Writes for the previous owner are refused while the owner differs.
        await db.keyValue.put({ key: CACHE_OWNER, value: userId });
      }
    },

    // Removes what the previous user's session left in memory and in IndexedDB and localStorage.
    // Tokens are not touched here; sign-out clears them.
    async purgeUserData() {
      this.resetUserMemory();
      // One IndexedDB transaction: the cache is either purged whole or not at all.
      await db.transaction('rw', [db.accounts, db.transactions, db.transactionNames, db.keyValue], async () => {
        await db.accounts.clear();
        await db.transactions.clear();
        await db.transactionNames.clear();
        await db.keyValue.delete('settings');
        await db.keyValue.delete(CACHE_OWNER);
      });
      Storage.remove('user');
      Storage.remove('settings');
      Storage.remove('transactionNames');
    },

    // The screens' in-memory data for the user, not the session.
    resetUserMemory() {
      useUserStore().user = null;
      useAccountsStore().accounts = [];
      useAccountsStore().transactionsByAccount = [];
      useTransactionsStore().transactionNames = [];
      useSettingsStore().settings = {};
      useRecurringTransactionsStore().recurringTransactions = [];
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
      endSession();
      // Nothing sent from here on carries an earlier session's token, and no countdown refreshes it.
      this.pauseCountdownExpiry();
      this.accessToken = null;
      this.refreshToken = null;
      this.expiresIn = null;
      const epoch = currentSessionEpoch();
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
        if (epoch !== currentSessionEpoch()) {
          throw new SessionEndedError('The session changed during authentication.');
        }
        tokenVersion += 1;
        const installed = tokenVersion;
        Storage.set('accessToken', data.accessToken);
        this.accessToken = data.accessToken;
        await db.keyValue.put({ key: 'accessToken', value: data.accessToken });
        if (epoch !== currentSessionEpoch() || installed !== tokenVersion) {
          await db.keyValue.delete('accessToken');
          throw new SessionEndedError('The session changed while the token was saved.');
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
    // The other tab also purged the cache, so only this tab's memory is cleared.
    dropSession() {
      endSession();
      this.pauseCountdownExpiry();
      this.sessionUserId = null;
      this.accessToken = null;
      this.refreshToken = null;
      this.expiresIn = null;
      this.resetUserMemory();
      useSyncStore().updatePendingOpsCount();
      Router.replace('/signin');
    },

    // Another tab signing out, or signing in as another user, ends this tab's session too.
    // A refresh by the same user in another tab keeps it.
    watchOtherTabs() {
      const onStorage = (event: StorageEvent) => {
        if (event.storageArea !== window.localStorage) return;
        if (!this.accessToken && !this.sessionUserId) return;
        if (otherTabEndsSession(event, { accessToken: this.accessToken, sessionUserId: this.sessionUserId })) {
          this.dropSession();
        }
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },

    async logout() {
      endSession();
      this.pauseCountdownExpiry();
      this.sessionUserId = null;
      this.accessToken = null;
      this.refreshToken = null;
      this.expiresIn = null;
      this.resetUserMemory();

      Storage.remove('accessToken');
      Storage.remove('refreshToken');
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
      await this.purgeUserData();
      await db.keyValue.clear();
      useRecurringTransactionsStore().recurringTransactions = [];

      Router.replace('/signin');
    }
  }
});
