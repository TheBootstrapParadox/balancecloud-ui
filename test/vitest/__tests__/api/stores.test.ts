// Every store action that calls the API, against the mock server.
import {
  describe, it, expect, vi, beforeEach, afterEach
} from 'vitest';
import 'fake-indexeddb/auto';
import { setActivePinia, createPinia } from 'pinia';
import { Dark } from 'src/ui/dark';
import { LocalStorage } from '../../helpers/ui-api';
import {
  useApiServer, reply, networkError, requests, HOST
} from '../../helpers/server';
import Router from 'src/router';
import api from 'src/api/index';
import { db } from 'src/services/localDb';
import { enqueue, getPendingOps } from 'src/services/syncQueue';
import { useAuthStore } from 'src/stores/authStore';
import { useUserStore } from 'src/stores/userStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useTransactionsStore } from 'src/stores/transactionsStore';
import { useRecurringTransactionsStore } from 'src/stores/recurringTransactionsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useSyncStore } from 'src/stores/syncStore';

vi.mock('src/ui/dark', async () => (await import('../../helpers/ui-api')).darkMock());
vi.mock('src/ui/dialog', async () => (await import('../../helpers/ui-api')).dialogMock());
vi.mock('src/ui/loadingBar', async () => (await import('../../helpers/ui-api')).loadingBarMock());
vi.mock('src/router', () => ({ default: { replace: vi.fn(), currentRoute: { value: { path: '/' } } } }));
vi.mock('src/router/index', () => ({ default: { replace: vi.fn(), currentRoute: { value: { path: '/' } } } }));

useApiServer();

const tokens = {
  accessToken: `h.${btoa('{"sub":"u1"}')}.s`, refreshToken: 'refresh', expiresIn: 3600
};
const user = { id: 'u1', name: 'Ann', email: 'a@example.test' };
const tx = {
  id: 't1', accountId: 'a1', amount: 5, transactionDate: '2026-01-01', cleared: false
} as never;

const sent = () => requests.map((r) => `${r.method} ${r.url.pathname.replace('/api/v1', '')}`);

beforeEach(async () => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  LocalStorage.clear();
  LocalStorage.set('user', user);
  LocalStorage.set('sessionUser', { id: 'u1', accessToken: 'tok-1' });
  useAuthStore().sessionUserId = 'u1';
  await Promise.all(db.tables.map((table) => table.clear()));
  // The cache belongs to the signed-in user, as after a sign-in.
  await db.keyValue.put({ key: 'cacheOwner', value: 'u1' });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'debug').mockImplementation(() => {});
  vi.spyOn(useAuthStore(), 'countDownTokenExpiry').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Endpoints that signing in touches, some of them without being awaited. */
function replySelf() {
  reply('get', 'me', user);
  reply('get', 'accounts', []);
  reply('get', 'transaction-names', []);
}
const namesFetched = () => vi.waitFor(() => expect(sent()).toContain('GET /transaction-names'));

describe('auth store', () => {
  it('signs in with a password, keeps the tokens and loads the user', async () => {
    reply('post', `${HOST}/oauth/token`, tokens);
    replySelf();
    const auth = useAuthStore();

    await auth.getOauthToken({ username: 'ann', password: 'pw' });
    await namesFetched();

    expect(requests[0]?.body).toMatchObject({ grant_type: 'password', username: 'ann', password: 'pw' });
    expect(auth.accessToken).toBe(tokens.accessToken);
    expect((await db.keyValue.get('refreshToken'))?.value).toBe('refresh');
    expect(useUserStore().user).toEqual(user);
  });

  it.each([
    ['a wrong password', { error: 'invalid_grant' }, 400, 'username and/or password is incorrect'],
    ['a server message', { message: 'Too many attempts' }, 429, 'Too many attempts'],
    ['an empty error', {}, 500, 'unexpected error']
  ])('reports %s', async (_, body, status, message) => {
    reply('post', `${HOST}/oauth/token`, body, status);
    const auth = useAuthStore();
    await expect(auth.getOauthToken({ username: 'ann', password: 'x' })).rejects.toThrow(message);
    expect(auth.accessToken).toBeNull();
  });

  it('refreshes a stored token', async () => {
    await db.keyValue.put({ key: 'refreshToken', value: 'old' });
    reply('post', `${HOST}/oauth/token`, tokens);
    await useAuthStore().fetchStoredToken();
    expect(requests[0]?.body).toMatchObject({ grant_type: 'refresh_token', refresh_token: 'old' });
    expect(useAuthStore().refreshToken).toBe('refresh');
  });

  it('signs out when the stored token is refused', async () => {
    await db.keyValue.put({ key: 'refreshToken', value: 'old' });
    reply('post', `${HOST}/oauth/token`, { error: 'invalid_grant' }, 400);
    const auth = useAuthStore();
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue();
    await auth.fetchStoredToken();
    expect(logout).toHaveBeenCalledOnce();
  });

  it('keeps queued changes on sign-out, and clears the in-memory caches', async () => {
    LocalStorage.set('user', user);
    await enqueue({ method: 'DELETE', url: '/transactions/t1' }, 'u1');
    useAccountsStore().transactionsByAccount = [{ accountId: 'a1', transactions: [tx] }];

    await useAuthStore().logout();

    expect(await getPendingOps('u1')).toHaveLength(1);
    expect(useAccountsStore().transactionsByAccount).toEqual([]);
  });

  // Another tab signs out or switches user: this tab must drop the session and its screens.
  const otherTab = (key: string, newValue: string | null) => window.dispatchEvent(
    new StorageEvent('storage', { key, newValue, storageArea: window.localStorage })
  );

  it('drops the session when another tab signs out', async () => {
    LocalStorage.set('accessToken', 'tok-a');
    LocalStorage.set('sessionUser', { id: 'u1', accessToken: 'tok-a' });
    useAuthStore().accessToken = 'tok-a';
    useAuthStore().sessionUserId = 'u1';
    const stop = useAuthStore().watchOtherTabs();

    window.localStorage.removeItem('accessToken');
    window.localStorage.removeItem('sessionUser');
    otherTab('accessToken', null);

    expect(useAuthStore().accessToken).toBeNull();
    expect(useAuthStore().sessionUserId).toBeNull();
    expect(Router.replace).toHaveBeenCalledWith('/signin');
    stop();
  });

  it('drops the session when another tab signs in as someone else', async () => {
    useAuthStore().accessToken = 'tok-a';
    useAuthStore().sessionUserId = 'u1';
    const stop = useAuthStore().watchOtherTabs();

    LocalStorage.set('accessToken', 'tok-b');
    LocalStorage.set('sessionUser', { id: 'u2', accessToken: 'tok-b' });
    otherTab('sessionUser', JSON.stringify({ id: 'u2', accessToken: 'tok-b' }));

    expect(useAuthStore().accessToken).toBeNull();
    expect(useAuthStore().sessionUserId).toBeNull();
    stop();
  });

  it('keeps the session when another tab only refreshes the same user\'s token', async () => {
    useAuthStore().accessToken = 'tok-a';
    useAuthStore().sessionUserId = 'u1';
    const stop = useAuthStore().watchOtherTabs();

    LocalStorage.set('accessToken', 'tok-a2');
    LocalStorage.set('sessionUser', { id: 'u1', accessToken: 'tok-a2' });
    otherTab('accessToken', 'tok-a2');
    otherTab('sessionUser', JSON.stringify({ id: 'u1', accessToken: 'tok-a2' }));

    expect(useAuthStore().accessToken).toBe('tok-a');
    expect(useAuthStore().sessionUserId).toBe('u1');
    expect(Router.replace).not.toHaveBeenCalledWith('/signin');
    stop();
  });

  it('authenticates with an existing token', async () => {
    reply('post', 'authenticate', { accessToken: 'abc' });
    reply('get', 'me', user);
    reply('get', 'transaction-names', []);
    await expect(useAuthStore().authenticate('abc')).resolves.toBe('abc');
    await namesFetched();
    await vi.waitFor(() => expect(useUserStore().user).toEqual(user));
  });

  it('throws the server message when authentication fails', async () => {
    reply('post', 'authenticate', { message: 'Expired' }, 422);
    await expect(useAuthStore().authenticate('abc')).rejects.toBe('Expired');
    expect(useAuthStore().accessToken).toBeNull();
  });

  it('fails when authentication returns nothing', async () => {
    reply('post', 'authenticate', null);
    await expect(useAuthStore().authenticate('abc')).rejects.toThrow('during authentication');
  });

  it('passes on a dropped connection while authenticating', async () => {
    networkError('post', 'authenticate');
    await expect(useAuthStore().authenticate('abc')).rejects.toMatchObject({ message: expect.any(String) });
  });

  it('reports a dropped connection while signing in', async () => {
    networkError('post', `${HOST}/oauth/token`);
    await expect(useAuthStore().getOauthToken({ username: 'ann', password: 'x' }))
      .rejects.toThrow('unexpected error');
  });

  it('refreshes the token shortly before it expires', async () => {
    const auth = useAuthStore();
    vi.mocked(auth.countDownTokenExpiry).mockRestore();
    auth.refreshToken = 'old';
    auth.expiresIn = 130;
    const refresh = vi.spyOn(auth, 'refreshOauthToken').mockResolvedValue();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    auth.countDownTokenExpiry();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('registers a user', async () => {
    reply('post', 'register', { id: 'u2' });
    await expect(useAuthStore().registerUser({ email: 'b@example.test' })).resolves.toEqual({ id: 'u2' });
  });

  it('passes on a rejected registration', async () => {
    reply('post', 'register', { message: 'Taken' }, 422);
    await expect(useAuthStore().registerUser({})).rejects.toMatchObject({ response: { status: 422 } });
  });
});

describe('user store', () => {
  it('loads and remembers the current user', async () => {
    reply('get', 'me', user);
    reply('get', 'transaction-names', []);
    await useUserStore().getCurrentUser();
    await namesFetched();
    expect(useUserStore().user).toEqual(user);
    expect(LocalStorage.getItem('user')).toEqual(user);
  });

  it('throws the server message and keeps no user', async () => {
    reply('get', 'me', { message: 'No' }, 403);
    await expect(useUserStore().getCurrentUser()).rejects.toBe('No');
    expect(useUserStore().user).toBeNull();
  });

  it('uses the remembered user when the connection drops', async () => {
    LocalStorage.set('user', user);
    networkError('get', 'me');
    await expect(useUserStore().getCurrentUser()).resolves.toEqual(user);
  });

  it('does not call the API while offline', async () => {
    LocalStorage.clear();
    useSyncStore().isOnline = false;
    await expect(useUserStore().getCurrentUser()).resolves.toBeNull();
    LocalStorage.set('user', user);
    await expect(useUserStore().getCurrentUser()).resolves.toEqual(user);
    expect(requests).toEqual([]);
  });

  it('keeps a profile save made before sign-out, under its owner, and never sends it', async () => {
    useAuthStore().sessionUserId = 'u1';
    useUserStore().user = user as never;
    useUserStore().saveDelayMs = 20;
    useUserStore().saveUserValue({ key: 'name', value: 'Bo' });
    await useAuthStore().logout();
    await new Promise((r) => setTimeout(r, 60));

    expect(sent().filter((s) => s.startsWith('PATCH'))).toEqual([]);
    expect(await getPendingOps('u1')).toHaveLength(1);
  });

  it('keeps a profile answer for another user out of storage', async () => {
    LocalStorage.set('user', { ...user, name: 'Ann' });
    useAuthStore().sessionUserId = 'u1';
    useUserStore().user = { ...user, name: 'Ann' } as never;
    useUserStore().saveDelayMs = 5;
    reply('patch', 'me', { ...user, id: 'u2', name: 'X' });
    useUserStore().saveUserValue({ key: 'name', value: 'X' });
    await new Promise((r) => setTimeout(r, 60));

    expect((LocalStorage.getItem('user') as { name: string }).name).toBe('Ann');
  });

  it('drops a profile answer that arrives after sign-out', async () => {
    useAuthStore().sessionUserId = 'u1';
    useUserStore().user = { ...user } as never;
    useUserStore().saveDelayMs = 5;
    vi.spyOn(api, 'patch').mockImplementation(async () => {
      await useAuthStore().logout();
      return { data: { ...user, name: 'X' } } as never;
    });
    useUserStore().saveUserValue({ key: 'name', value: 'X' });
    await new Promise((r) => setTimeout(r, 60));

    expect(LocalStorage.getItem('user')).toBeNull();
  });

  it('confirms the session user with the token that /me answered for', async () => {
    reply('get', 'me', user);
    reply('get', 'accounts', []);
    reply('get', 'transaction-names', []);
    useAuthStore().accessToken = 'tok-1';
    useAuthStore().sessionUserId = null;

    await useUserStore().getCurrentUser();
    await namesFetched();

    expect(useAuthStore().sessionUserId).toBe('u1');
    expect(LocalStorage.getItem('sessionUser')).toEqual({ id: 'u1', accessToken: 'tok-1' });
  });

  it('restores the session user only when the stored token is the one it was confirmed with', async () => {
    LocalStorage.set('accessToken', 'restore-a');
    LocalStorage.set('sessionUser', { id: 'u1', accessToken: 'restore-a' });
    useAuthStore().sessionUserId = null;
    useAuthStore().restoreSessionUser();
    expect(useAuthStore().sessionUserId).toBe('u1');

    LocalStorage.set('accessToken', 'restore-b');
    useAuthStore().sessionUserId = null;
    useAuthStore().restoreSessionUser();
    expect(useAuthStore().sessionUserId).toBeNull();
  });

  it('clears the session before a waiting profile save is kept', async () => {
    useAuthStore().sessionUserId = 'u1';
    useAuthStore().accessToken = 'tok';
    const pending = useAuthStore().logout();
    expect(useAuthStore().accessToken).toBeNull();
    expect(useAuthStore().sessionUserId).toBeNull();
    await pending;
  });

  it('signs out even when a waiting profile save cannot be kept', async () => {
    useAuthStore().accessToken = 'tok';
    vi.spyOn(useUserStore(), 'cancelQueuedSave').mockRejectedValue(new Error('disk full'));

    await expect(useAuthStore().logout()).resolves.toBeUndefined();
    expect(useAuthStore().accessToken).toBeNull();
    expect(Router.replace).toHaveBeenCalledWith('/signin');
  });

  it('discards a profile response when the session changed during the request', async () => {
    LocalStorage.clear();
    vi.spyOn(api, 'get').mockImplementation(async () => {
      await useAuthStore().logout();
      return { data: user } as never;
    });

    expect(await useUserStore().getCurrentUser()).toBeNull();
    expect(LocalStorage.getItem('user')).toBeNull();
    expect(useAuthStore().sessionUserId).toBeNull();
  });

  it('fails when the connection drops and no user is remembered', async () => {
    LocalStorage.clear();
    networkError('get', 'me');
    await expect(useUserStore().getCurrentUser()).rejects.toMatchObject({ message: expect.any(String) });
  });

  it('opens the default account for a returning user', async () => {
    LocalStorage.set('user', user);
    useAuthStore().accessToken = 'abc';
    reply('get', 'me', user);
    reply('get', 'transaction-names', []);
    reply('get', 'settings', { defaultAccount: 'a1' });
    useUserStore().fetchStoredUser();
    await vi.waitFor(() => expect(Router.replace).toHaveBeenCalledWith('/app/accounts/a1'));
  });

  async function saveName() {
    const store = useUserStore();
    store.user = { ...user } as never;
    store.saveDelayMs = 0;
    store.saveUserValue({ key: 'name', value: 'Bea' });
    await vi.waitFor(() => expect(store.saveState).toBeNull());
    return store;
  }

  it('saves a changed value', async () => {
    reply('patch', 'me', { ...user, name: 'Bea' });
    const store = await saveName();
    expect(requests[0]?.body).toEqual({ name: 'Bea' });
    expect(store.user?.name).toBe('Bea');
  });

  it('queues the change when the connection drops', async () => {
    networkError('patch', 'me');
    await saveName();
    expect(await getPendingOps('u1')).toMatchObject([{ method: 'PUT', url: '/me', body: { name: 'Bea' } }]);
  });

  it('queues the change while offline', async () => {
    useSyncStore().isOnline = false;
    await saveName();
    expect(requests).toEqual([]);
    expect(await getPendingOps('u1')).toHaveLength(1);
  });

  it('does not queue a change the server refuses', async () => {
    reply('patch', 'me', { message: 'No' }, 422);
    await saveName();
    expect(await getPendingOps('u1')).toEqual([]);
  });
});

describe('accounts store', () => {
  it('loads accounts, filling in a missing balance', async () => {
    reply('get', 'accounts', [{ id: 'a1', accountTypeId: 1, name: 'Cash' }]);
    const accounts = await useAccountsStore().getAccounts(true);
    expect(accounts[0]?.balance).toMatchObject({ accountId: 'a1', amount: 0 });
    expect(await db.accounts.count()).toBe(1);
  });

  it('keeps cached accounts when the connection drops, but reports a server error', async () => {
    await db.accounts.put({ id: 'a1', accountTypeId: 1, name: 'Cash' });
    const store = useAccountsStore();
    networkError('get', 'accounts');
    await expect(store.getAccounts()).resolves.toHaveLength(1);
    reply('get', 'accounts', {}, 500);
    await expect(store.getAccounts(true)).rejects.toThrow();
    expect(useSyncStore().isSyncing).toBe(false);
  });

  it('updates one balance', async () => {
    const store = useAccountsStore();
    store.accounts = [{ id: 'a1' }] as never;
    reply('get', 'accounts/a1', { balance: { accountId: 'a1', amount: 9 } });
    await store.getAccountBalance('a1');
    expect(store.accounts[0]?.balance?.amount).toBe(9);
    reply('get', 'accounts/a1', {}, 404);
    await expect(store.getAccountBalance('a1')).rejects.toThrow();
  });

  it('loads an account\'s transactions', async () => {
    reply('get', 'accounts/a1/transactions', [tx]);
    const result = await useAccountsStore().getAccountTransactions({ accountId: 'a1', params: {} as never });
    expect(result.count).toBe(1);
    expect(await db.transactions.count()).toBe(1);
  });

  it('returns cached transactions when the connection drops, but reports a server error', async () => {
    await db.transactions.put(tx);
    const store = useAccountsStore();
    const load = () => store.getAccountTransactions({ accountId: 'a1', params: {} as never });
    networkError('get', 'accounts/a1/transactions');
    await expect(load()).resolves.toMatchObject({ count: 1 });
    reply('get', 'accounts/a1/transactions', {}, 500);
    await expect(load()).rejects.toThrow();
  });

  const inState = () => useAccountsStore().transactions('a1')?.transactions ?? [];

  it('creates a transaction and adopts the server id', async () => {
    reply('post', 'transactions', { ...(tx as object), id: 'server-id' });
    await useAccountsStore().createTransaction(tx);
    expect(inState().map((t) => t.id)).toEqual(['server-id']);
    expect(await db.transactions.get('t1')).toBeUndefined();
  });

  it('removes a new transaction the server refuses', async () => {
    reply('post', 'transactions', {}, 422);
    await expect(useAccountsStore().createTransaction(tx)).rejects.toThrow();
    expect(inState()).toEqual([]);
    expect(await db.transactions.count()).toBe(0);
  });

  it('updates a transaction, and reverts when the server refuses', async () => {
    await db.transactions.put(tx);
    const store = useAccountsStore();
    reply('put', 'transactions/t1');
    await store.updateTransaction({ ...(tx as object), amount: 7 } as never);
    expect(inState()[0]?.amount).toBe(7);
    reply('put', 'transactions/t1', {}, 422);
    await expect(store.updateTransaction({ ...(tx as object), amount: 99 } as never)).rejects.toThrow();
    expect(inState()[0]?.amount).toBe(7);
  });

  it('deletes a transaction, and restores it when the server refuses', async () => {
    const store = useAccountsStore();
    const remove = () => store.deleteTransaction({ accountId: 'a1', transactionId: 't1' });
    await db.transactions.put(tx);
    reply('delete', 'transactions/t1', {}, 403);
    await expect(remove()).rejects.toThrow();
    expect(await db.transactions.count()).toBe(1);
    reply('delete', 'transactions/t1');
    await remove();
    expect(await db.transactions.count()).toBe(0);
  });

  it.each([
    ['create', 'post', 'transactions', 'POST'],
    ['update', 'put', 'transactions/t1', 'PUT'],
    ['delete', 'delete', 'transactions/t1', 'DELETE']
  ] as const)('queues a %s when the connection drops or the app is offline', async (action, method, path, queued) => {
    const store = useAccountsStore();
    const run = () => ({
      create: () => store.createTransaction(tx),
      update: () => store.updateTransaction(tx),
      delete: () => store.deleteTransaction({ accountId: 'a1', transactionId: 't1' })
    }[action]());

    networkError(method, path);
    await run();
    useSyncStore().isOnline = false;
    await run();

    expect(requests).toHaveLength(1);
    expect((await getPendingOps('u1')).map((op) => op.method)).toEqual([queued, queued]);
  });
});

describe('transactions store', () => {
  it('loads and caches transaction names', async () => {
    reply('get', 'transaction-names', [{ id: 'n1', userId: 'u1', name: 'Rent' }]);
    await useTransactionsStore().fetchTransactionNames();
    expect(useTransactionsStore().transactionNames).toHaveLength(1);
    expect(await db.transactionNames.count()).toBe(1);
  });

  it('reads cached names while offline', async () => {
    await db.transactionNames.put({ id: 'n1', userId: 'u1', name: 'Rent' });
    useSyncStore().isOnline = false;
    await useTransactionsStore().fetchTransactionNames();
    expect(useTransactionsStore().transactionNames).toHaveLength(1);
    expect(requests).toEqual([]);
  });

  it('keeps the names it has when the request fails', async () => {
    reply('get', 'transaction-names', {}, 500);
    await expect(useTransactionsStore().fetchTransactionNames()).rejects.toThrow();
    expect(useTransactionsStore().transactionNames).toEqual([]);
  });
});

describe('recurring transactions store', () => {
  const item = { id: 'r1', amount: 1 };

  it('loads, creates, updates and removes', async () => {
    const store = useRecurringTransactionsStore();
    reply('get', 'recurring-transactions', [item]);
    await store.fetchAll();
    reply('post', 'recurring-transactions', { id: 'r2', amount: 2 });
    await store.create({ amount: 2 } as never);
    reply('put', 'recurring-transactions/r1', { ...item, amount: 3 });
    await store.update({ ...item, amount: 3 } as never);
    reply('delete', 'recurring-transactions/r2');
    await store.remove('r2');
    expect(store.all).toEqual([{ id: 'r1', amount: 3 }]);
  });

  it.each([
    ['fetchAll', 'get', 'recurring-transactions'],
    ['create', 'post', 'recurring-transactions'],
    ['update', 'put', 'recurring-transactions/r1'],
    ['remove', 'delete', 'recurring-transactions/r1']
  ] as const)('leaves the list unchanged when %s fails', async (action, method, path) => {
    const store = useRecurringTransactionsStore();
    store.recurringTransactions = [item] as never;
    reply(method, path, {}, 500);
    const arg = (action === 'remove' ? 'r1' : item) as never;
    await expect(store[action](arg)).rejects.toThrow();
    expect(store.all).toEqual([item]);
  });
});

describe('settings store', () => {
  it('loads settings from the server and applies the theme', async () => {
    reply('get', 'settings', { darkTheme: 'Dark', showFuture: '0' });
    await useSettingsStore().fetchSettings();
    expect(useSettingsStore().settings).toEqual({ darkTheme: 'Dark', showFuture: false });
    expect(Dark.set).toHaveBeenCalledWith(true);
  });

  it('falls back to cached settings, and fails when there are none', async () => {
    reply('get', 'settings', {}, 500);
    await expect(useSettingsStore().fetchSettings(true)).rejects.toThrow();
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'System' } });
    await useSettingsStore().fetchSettings(true);
    expect(Dark.set).toHaveBeenCalledWith('auto');
  });

  it('saves a setting', async () => {
    reply('post', 'settings/showFuture');
    await useSettingsStore().saveSetting('showFuture', true);
    expect(requests[0]?.body).toEqual({ value: true });
  });

  it('queues a setting when offline or the connection drops', async () => {
    networkError('post', 'settings/x');
    await useSettingsStore().saveSetting('x', 1);
    useSyncStore().isOnline = false;
    await useSettingsStore().saveSetting('x', 2);
    expect(await getPendingOps('u1')).toHaveLength(2);
  });

  it('records the owner from the session, not the stored user', async () => {
    LocalStorage.set('user', { id: 'u2' });
    useAuthStore().sessionUserId = 'u1';
    networkError('post', 'settings/x');
    await useSettingsStore().saveSetting('x', 1);
    expect(await getPendingOps('u1')).toHaveLength(1);
    expect(await getPendingOps('u2')).toEqual([]);
  });

  it('reports a setting the server refuses', async () => {
    reply('post', 'settings/x', {}, 422);
    await expect(useSettingsStore().saveSetting('x', 1)).rejects.toThrow();
    expect(await getPendingOps('u1')).toEqual([]);
  });
});

describe('sync store', () => {
  async function queueThree(ownerId = 'u1') {
    await db.pendingOps.bulkAdd([
      { id: '1', method: 'POST', url: '/transactions', body: {}, createdAt: 1, ownerId },
      { id: '2', method: 'PUT', url: '/transactions/t1', body: {}, createdAt: 2, ownerId },
      { id: '3', method: 'DELETE', url: '/transactions/t2', createdAt: 3, ownerId }
    ]);
  }

  function replyReload() {
    replySelf();
    reply('get', 'settings', {});
  }

  beforeEach(() => {
    LocalStorage.set('user', user);
    useAuthStore().sessionUserId = 'u1';
  });

  it('sends queued changes in order, then reloads', async () => {
    await queueThree();
    reply('post', 'transactions');
    reply('put', 'transactions/t1');
    reply('delete', 'transactions/t2');
    replyReload();

    await useSyncStore().flushPendingOps();
    await vi.waitFor(() => expect(sent()).toEqual(
      expect.arrayContaining(['GET /transaction-names', 'GET /settings'])
    ));

    expect(sent().slice(0, 3)).toEqual(['POST /transactions', 'PUT /transactions/t1', 'DELETE /transactions/t2']);
    expect(useSyncStore().pendingOpsCount).toBe(0);
    expect(useSyncStore().lastSync).not.toBeNull();
  });

  it('stops at the first failure and keeps the rest', async () => {
    await queueThree();
    reply('post', 'transactions', {}, 500);

    await useSyncStore().flushPendingOps();

    expect(sent()).toEqual(['POST /transactions']);
    expect(useSyncStore().pendingOpsCount).toBe(3);
    expect(useSyncStore().isSyncing).toBe(false);
  });

  const refusal = (status?: number) => Object.assign(new Error(`HTTP `), {
    isAxiosError: true,
    response: status === undefined ? undefined : { status }
  });
  const writes = () => requests.map((r) => r.method).filter((m) => m !== 'GET');

  it('keeps the queue and stops on a temporary failure, without marking anything', async () => {
    for (const failure of [refusal(429), refusal(401), refusal(503), refusal(), new Error('timeout')]) {
      await queueThree();
      vi.spyOn(api, 'post').mockRejectedValueOnce(failure);
      await useSyncStore().flushPendingOps();
      expect(await getPendingOps('u1')).toHaveLength(3);
      expect((await getPendingOps('u1')).filter((o) => o.refused)).toEqual([]);
      await db.pendingOps.clear();
      vi.restoreAllMocks();
    }
  });

  it('marks a change the server refuses, skips its dependents, and sends the rest', async () => {
    await db.pendingOps.bulkAdd([
      { id: '1', method: 'POST', url: '/transactions', body: { id: 't9' }, createdAt: 1, ownerId: 'u1' },
      { id: '2', method: 'PUT', url: '/transactions/t9', body: {}, createdAt: 2, ownerId: 'u1' },
      { id: '3', method: 'PUT', url: '/transactions/t1', body: {}, createdAt: 3, ownerId: 'u1' },
      { id: '4', method: 'DELETE', url: '/transactions/t2', createdAt: 4, ownerId: 'u1' }
    ]);
    vi.spyOn(api, 'post').mockRejectedValueOnce(refusal(422));
    reply('put', 'transactions/t1');
    reply('delete', 'transactions/t2');
    replyReload();

    await useSyncStore().flushPendingOps();

    expect(writes()).toEqual(['PUT', 'DELETE']);
    const left = await getPendingOps('u1');
    expect(left.map((o) => o.id)).toEqual(['1', '2']);
    expect(left[0]?.refused?.status).toBe(422);
    expect(left[1]?.refused).toBeUndefined();
    expect(useSyncStore().pendingOpsCount).toBe(2);
    expect(useSyncStore().stuckOpsCount).toBe(1);
  });

  it('does not resend a marked change on a later flush', async () => {
    await db.pendingOps.add({ id: '1', method: 'POST', url: '/transactions', body: { id: 't9' }, createdAt: 1, ownerId: 'u1', refused: { status: 422, at: 1 } });
    await useSyncStore().flushPendingOps();
    expect(requests).toEqual([]);
  });

  it('retries the marked changes when asked, and sends them once they are accepted', async () => {
    await db.pendingOps.add({ id: '1', method: 'POST', url: '/transactions', body: { id: 't9' }, createdAt: 1, ownerId: 'u1', refused: { status: 422, at: 1 } });
    reply('post', 'transactions');
    replyReload();

    await useSyncStore().retryStuckOps();

    expect(writes()).toEqual(['POST']);
    expect(await getPendingOps('u1')).toEqual([]);
    expect(useSyncStore().stuckOpsCount).toBe(0);
  });

  it('deletes one marked change, which releases its dependents', async () => {
    await db.pendingOps.bulkAdd([
      { id: '1', method: 'POST', url: '/transactions', body: { id: 't9' }, createdAt: 1, ownerId: 'u1', refused: { status: 422, at: 1 } },
      { id: '2', method: 'PUT', url: '/transactions/t9', body: {}, createdAt: 2, ownerId: 'u1' }
    ]);
    reply('put', 'transactions/t9');
    replyReload();

    await useSyncStore().deleteStuckOp('1');

    expect(useSyncStore().stuckOpsCount).toBe(0);
    expect(await getPendingOps('u1').then((ops) => ops.map((o) => o.id))).toEqual(['2']);
    await useSyncStore().flushPendingOps();
    expect(writes()).toEqual(['PUT']);
  });

  it('does nothing with an empty queue', async () => {
    await useSyncStore().flushPendingOps();
    expect(requests).toEqual([]);
  });

  it('counts queued changes', async () => {
    LocalStorage.set('user', user);
    await enqueue({ method: 'DELETE', url: '/x' }, 'u1');
    await useSyncStore().updatePendingOpsCount();
    expect(useSyncStore().pendingOpsCount).toBe(1);
  });

  it('sends nothing when no user is signed in', async () => {
    LocalStorage.clear();
    useAuthStore().sessionUserId = null;
    await queueThree();
    await useSyncStore().flushPendingOps();
    expect(requests).toEqual([]);
    expect(await db.pendingOps.count()).toBe(3);
  });

  it('sends only the signed-in user\'s changes and keeps the rest', async () => {
    LocalStorage.set('user', user);
    await queueThree('u2');
    await db.pendingOps.add({ id: '4', method: 'DELETE', url: '/transactions/t3', createdAt: 4, ownerId: 'u1' });
    reply('delete', 'transactions/t3');
    replyReload();

    await useSyncStore().flushPendingOps();

    expect(sent().filter((s) => s.startsWith('DELETE'))).toEqual(['DELETE /transactions/t3']);
    expect(await db.pendingOps.where('ownerId').equals('u2').count()).toBe(3);
    expect(useSyncStore().pendingOpsCount).toBe(0);
  });

  it('stops before the next change when the signed-in user changes', async () => {
    LocalStorage.set('user', user);
    await queueThree();
    const post = vi.spyOn(api, 'post').mockImplementation(async () => {
      useAuthStore().sessionUserId = 'u2';
      return { data: {} } as never;
    });

    await useSyncStore().flushPendingOps();

    expect(post).toHaveBeenCalledTimes(1);
    expect(await db.pendingOps.where('ownerId').equals('u1').count()).toBe(2);
  });

  it('sends nothing when the session belongs to another user', async () => {
    await queueThree();
    useAuthStore().sessionUserId = 'u2';

    await useSyncStore().flushPendingOps();

    expect(requests).toEqual([]);
    expect(await db.pendingOps.count()).toBe(3);
  });

  it('stops when the session changes during a send', async () => {
    await queueThree();
    const post = vi.spyOn(api, 'post').mockImplementation(async () => {
      // Signing out ends the session. A token refresh alone keeps it (BAL-51).
      await useAuthStore().logout();
      return { data: {} } as never;
    });

    await useSyncStore().flushPendingOps();

    expect(post).toHaveBeenCalledTimes(1);
    expect(await db.pendingOps.where('ownerId').equals('u1').count()).toBe(2);
  });

  it('sends each change once when two flushes overlap', async () => {
    LocalStorage.set('user', user);
    await queueThree();
    reply('post', 'transactions');
    reply('put', 'transactions/t1');
    reply('delete', 'transactions/t2');
    replyReload();

    await Promise.all([useSyncStore().flushPendingOps(), useSyncStore().flushPendingOps()]);

    expect(sent().filter((s) => s === 'POST /transactions')).toHaveLength(1);
  });

  it('sends the queue when the user loads, after a sign-in', async () => {
    LocalStorage.clear();
    useAuthStore().accessToken = 'tok-1';
    useAuthStore().sessionUserId = null;
    await queueThree();
    replySelf();
    reply('post', 'transactions');
    reply('put', 'transactions/t1');
    reply('delete', 'transactions/t2');
    reply('get', 'settings', {});

    await useUserStore().getCurrentUser();

    await vi.waitFor(() => expect(sent()).toContain('POST /transactions'));
    await vi.waitFor(() => expect(sent()).toContain('DELETE /transactions/t2'));
  });
});
