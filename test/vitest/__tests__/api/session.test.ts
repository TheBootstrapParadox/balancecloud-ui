// BAL-51: one session model. Cache ownership, responses from ended sessions, other tabs,
// and refreshes that finish after a session ended. Every request goes to the mock server.
import {
  describe, it, expect, vi, beforeEach, afterEach
} from 'vitest';
import 'fake-indexeddb/auto';
import { setActivePinia, createPinia } from 'pinia';
import { http, HttpResponse } from 'msw';
import { LocalStorage } from '../../helpers/ui-api';
import Storage from 'src/utils/storage';
import {
  useApiServer, server, reply, networkError, requests, HOST, BASE
} from '../../helpers/server';
import Router from 'src/router';
import { db } from 'src/services/localDb';
import { enqueue, getPendingOps } from 'src/services/syncQueue';
import { useAuthStore } from 'src/stores/authStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useRecurringTransactionsStore } from 'src/stores/recurringTransactionsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useSyncStore } from 'src/stores/syncStore';
import { useAppStore } from 'src/stores/appStore';
import { useUserStore } from 'src/stores/userStore';
import { useTransactionsStore } from 'src/stores/transactionsStore';

vi.mock('src/ui/dark', async () => (await import('../../helpers/ui-api')).darkMock());
vi.mock('src/ui/dialog', async () => (await import('../../helpers/ui-api')).dialogMock());
vi.mock('src/ui/loadingBar', async () => (await import('../../helpers/ui-api')).loadingBarMock());
vi.mock('src/router', () => ({ default: { replace: vi.fn(), currentRoute: { value: { path: '/' } } } }));
vi.mock('src/router/index', () => ({ default: { replace: vi.fn(), currentRoute: { value: { path: '/' } } } }));

useApiServer();

// A token the app can read: a valid header, a payload with the expiry, and a signature.
const token = (sub: string) => [
  btoa('{"alg":"none"}'),
  btoa(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600 })),
  'sig'
].join('.');
const tokenA = token('u1');
const tokenB = token('u2');
const tokensFor = (access: string) => ({ accessToken: access, refreshToken: `refresh-${access.length}`, expiresIn: 3600 });

const userOf = (id: string) => ({ id, name: id, email: `${id}@example.test` });
const account = (id: string) => ({ id, accountTypeId: 1, name: `Account ${id}` });
const sent = () => requests.map((r) => `${r.method} ${r.url.pathname.replace('/api/v1', '')}`);
// Another tab's storage event, as the browser delivers it to this tab.
const otherTab = (key: string | null, newValue: string | null) => window.dispatchEvent(
  new StorageEvent('storage', { key, newValue, storageArea: window.localStorage })
);

/** A request that waits until the test lets it answer. */
function gate(method: 'get' | 'post', path: string, body: unknown, status = 200) {
  let open!: () => void;
  const released = new Promise<void>((resolve) => { open = resolve; });
  const url = path.startsWith('http') ? path : `${BASE}/${path}`;
  server.use(http[method](url, async () => {
    await released;
    return HttpResponse.json(body as never, { status });
  }));
  return open;
}

/** Signs the test in as `id`: memory, storage and the cache owner, as a real sign-in leaves them. */
async function signedInAs(id: string, access = id === 'u1' ? tokenA : tokenB) {
  const auth = useAuthStore();
  auth.accessToken = access;
  auth.refreshToken = 'refresh-1';
  auth.sessionUserId = id;
  LocalStorage.set('accessToken', access);
  LocalStorage.set('refreshToken', 'refresh-1');
  LocalStorage.set('sessionUser', { id, accessToken: access });
  LocalStorage.set('user', userOf(id));
  await db.keyValue.put({ key: 'accessToken', value: access });
  await db.keyValue.put({ key: 'refreshToken', value: 'refresh-1' });
  await db.keyValue.put({ key: 'cacheOwner', value: id });
  return auth;
}

/** Cached data of user u1, as a previous session left it. */
async function cacheOfU1() {
  await db.accounts.put({ ...account('old-1') } as never);
  await db.transactions.put({ id: 'old-t', accountId: 'old-1' } as never);
  await db.transactionNames.put({ id: 'n1', userId: 'u1', name: 'Rent' } as never);
  await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark' } });
  LocalStorage.set('settings', { darkTheme: 'Dark' });
  useAccountsStore().accounts = [account('old-1')] as never;
  useSettingsStore().settings = { darkTheme: 'Dark' };
  useRecurringTransactionsStore().recurringTransactions = [{ id: 'r-old' }] as never;
}

beforeEach(async () => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  LocalStorage.clear();
  useSyncStore().setOnlineState(true);
  await Promise.all(db.tables.map((table) => table.clear()));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'debug').mockImplementation(() => {});
  vi.spyOn(useAuthStore(), 'countDownTokenExpiry').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('cache owner (BAL-51)', () => {
  it('purges the previous user\'s cache before the new user\'s accounts load at start-up', async () => {
    await cacheOfU1();
    await db.keyValue.delete('cacheOwner');
    await enqueue({ method: 'DELETE', url: '/transactions/old-t' }, 'u1');
    // The stored identity is user B, confirmed with the stored token; the cache belongs to A.
    await signedInAs('u2');
    await db.keyValue.put({ key: 'cacheOwner', value: 'u1' });
    await db.accounts.put(account('old-1') as never);
    reply('get', 'me', userOf('u2'));
    reply('get', 'transaction-names', []);
    reply('get', 'settings', {});
    let seen: { accounts: number; names: number } | null = null;
    server.use(http.get(`${BASE}/accounts`, async () => {
      seen = {
        accounts: await db.accounts.count(),
        names: await db.transactionNames.count()
      };
      return HttpResponse.json([]);
    }));

    await useAppStore().initialize();
    await useAccountsStore().getAccounts(true);

    expect(seen).toEqual({ accounts: 0, names: 0 });
    expect(useAccountsStore().accounts).toEqual([]);
    expect(useRecurringTransactionsStore().recurringTransactions).toEqual([]);
    expect(useSettingsStore().settings).toEqual({});
    expect((await db.keyValue.get('cacheOwner'))?.value).toBe('u2');
    expect(await getPendingOps('u1')).toHaveLength(1);
  });

  it('purges the cache when another user signs in, before that user\'s accounts load', async () => {
    await cacheOfU1();
    await db.keyValue.put({ key: 'cacheOwner', value: 'u1' });
    await enqueue({ method: 'DELETE', url: '/transactions/old-t' }, 'u1');
    server.use(http.post(`${HOST}/oauth/token`, () => HttpResponse.json(tokensFor(tokenB))));
    reply('get', 'me', userOf('u2'));
    reply('get', 'transaction-names', []);
    let seen = -1;
    server.use(http.get(`${BASE}/accounts`, async () => {
      seen = await db.accounts.count();
      return HttpResponse.json([]);
    }));

    await useAuthStore().getOauthToken({ username: 'bea', password: 'pw' });
    await useAccountsStore().getAccounts(true);

    expect(seen).toBe(0);
    expect(useAccountsStore().accounts).toEqual([]);
    expect(await getPendingOps('u1')).toHaveLength(1);
  });

  it('keeps the cache for the same user who starts offline', async () => {
    await signedInAs('u1');
    await db.accounts.put(account('a1') as never);
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark' } });
    useSyncStore().setOnlineState(false);

    await useAppStore().initialize();

    expect(await db.accounts.count()).toBe(1);
    expect(useAuthStore().sessionUserId).toBe('u1');
    expect(useUserStore().user).toMatchObject({ id: 'u1' });
    expect(requests).toEqual([]);
  });

  it('keeps the owner\'s cache at start-up when the stored token has expired and refreshes', async () => {
    const expired = [btoa('{"alg":"none"}'), btoa(JSON.stringify({ sub: 'u1', exp: 1 })), 'sig'].join('.');
    await signedInAs('u1', expired);
    await db.accounts.put(account('a1') as never);
    server.use(http.post(`${HOST}/oauth/token`, () => HttpResponse.json(tokensFor(tokenA))));
    reply('get', 'me', userOf('u1'));
    reply('get', 'transaction-names', []);
    reply('get', 'settings', {});

    await useAppStore().initialize();

    expect(await db.accounts.count()).toBe(1);
    expect(useAuthStore().sessionUserId).toBe('u1');
  });
});

describe('responses from an ended session (BAL-51)', () => {
  it('does not store a response to a request sent before sign-out', async () => {
    await signedInAs('u1');
    const open = gate('get', 'accounts', [account('a1')]);

    const loading = useAccountsStore().getAccounts(true).catch((e) => e);
    await vi.waitFor(() => expect(sent()).toContain('GET /accounts'));
    await useAuthStore().logout();
    open();
    await loading;

    expect(useAccountsStore().accounts).toEqual([]);
    expect(await db.accounts.count()).toBe(0);
  });

  it('keeps the response to a request in flight during a same-user refresh', async () => {
    const auth = await signedInAs('u1');
    const open = gate('get', 'accounts', [account('a1')]);
    server.use(http.post(`${HOST}/oauth/token`, () => HttpResponse.json(tokensFor(tokenA + 'x'))));

    const loading = useAccountsStore().getAccounts(true);
    await vi.waitFor(() => expect(sent()).toContain('GET /accounts'));
    await auth.refreshOauthToken();
    open();
    await loading;

    expect(await db.accounts.count()).toBe(1);
    expect(useAccountsStore().accounts).toHaveLength(1);
  });

  it('does not store a change answered after sign-out, and keeps it queued for its owner', async () => {
    await signedInAs('u1');
    const open = gate('post', 'transactions', { id: 't9', accountId: 'a1' });

    const creating = useAccountsStore().createTransaction({ id: 't9', accountId: 'a1', amount: 5 } as never).catch((e) => e);
    await vi.waitFor(() => expect(sent()).toContain('POST /transactions'));
    await useAuthStore().logout();
    open();
    await creating;

    expect(await db.transactions.count()).toBe(0);
    expect(await getPendingOps('u1')).toHaveLength(1);
  });
});

describe('other tabs (BAL-51)', () => {
  it('ends the session on another tab\'s sign-out, from the event alone', async () => {
    const auth = await signedInAs('u1');
    const stop = auth.watchOtherTabs();

    // The stored value is still there: the event itself says the other tab signed out.
    otherTab('accessToken', null);

    expect(auth.accessToken).toBeNull();
    expect(auth.sessionUserId).toBeNull();
    stop();
  });

  it('ends the session of a tab with unknown identity when another tab stores a different token', async () => {
    const auth = useAuthStore();
    auth.accessToken = 'tok-a';
    auth.sessionUserId = null;
    const stop = auth.watchOtherTabs();

    otherTab('accessToken', 'tok-b');

    expect(auth.accessToken).toBeNull();
    expect(Router.replace).toHaveBeenCalledWith('/signin');
    stop();
  });

  it('keeps the session of a tab with unknown identity when another tab stores the same token', async () => {
    const auth = useAuthStore();
    auth.accessToken = 'tok-a';
    auth.sessionUserId = null;
    const stop = auth.watchOtherTabs();

    otherTab('accessToken', 'tok-a');
    otherTab('sessionUser', JSON.stringify({ id: 'u1', accessToken: 'tok-a' }));

    expect(auth.accessToken).toBe('tok-a');
    stop();
  });

  it('ends the session when storage is cleared in another tab', async () => {
    const auth = await signedInAs('u1');
    const stop = auth.watchOtherTabs();

    otherTab(null, null);

    expect(auth.accessToken).toBeNull();
    stop();
  });
});

describe('refresh that ends with the session (BAL-51)', () => {
  it('writes no token when another tab signs out during a refresh', async () => {
    const auth = await signedInAs('u1');
    const stop = auth.watchOtherTabs();
    let release!: () => void;
    const released = new Promise<void>((resolve) => { release = resolve; });
    server.use(http.post(`${HOST}/oauth/token`, async () => {
      await released;
      return HttpResponse.json(tokensFor(tokenA + 'y'));
    }));

    const refreshing = auth.refreshOauthToken().catch((e) => e);
    await vi.waitFor(() => expect(sent()).toContain('POST /oauth/token'));
    LocalStorage.clear();
    await db.keyValue.clear();
    otherTab('accessToken', null);
    release();
    await refreshing;

    expect(auth.accessToken).toBeNull();
    expect(LocalStorage.getItem('accessToken')).toBeNull();
    expect(LocalStorage.getItem('refreshToken')).toBeNull();
    expect(await db.keyValue.get('accessToken')).toBeUndefined();
    stop();
  });

  it('writes no token when a sign-in starts during a refresh', async () => {
    const auth = await signedInAs('u1');
    let release!: () => void;
    const released = new Promise<void>((resolve) => { release = resolve; });
    let posts = 0;
    server.use(http.post(`${HOST}/oauth/token`, async () => {
      posts += 1;
      if (posts === 1) {
        await released;
        return HttpResponse.json(tokensFor(tokenA + 'old'));
      }
      return HttpResponse.json(tokensFor(tokenB));
    }));
    reply('get', 'me', userOf('u2'));
    reply('get', 'transaction-names', []);
    reply('get', 'accounts', []);

    const refreshing = auth.refreshOauthToken().catch((e) => e);
    await vi.waitFor(() => expect(posts).toBe(1));
    await auth.getOauthToken({ username: 'bea', password: 'pw' });
    release();
    await refreshing;

    expect(auth.accessToken).toBe(tokenB);
    expect((await db.keyValue.get('accessToken'))?.value).toBe(tokenB);
  });
});

describe('sign-in start, owned writes and identity (BAL-51 review)', () => {
  it('a sign-in clears the previous tokens and countdown before it sends anything', async () => {
    const auth = await signedInAs('u1');
    auth.timeoutCountdown = setTimeout(() => {}, 60_000);
    const open = gate('post', `${HOST}/oauth/token`, tokensFor(tokenB));
    reply('get', 'me', userOf('u2'));
    reply('get', 'transaction-names', []);
    reply('get', 'accounts', []);

    const signingIn = auth.getOauthToken({ username: 'bea', password: 'pw' }).catch((e) => e);
    await vi.waitFor(() => expect(sent()).toContain('POST /oauth/token'));

    expect(auth.accessToken).toBeNull();
    expect(auth.refreshToken).toBeNull();
    expect(auth.timeoutCountdown).toBeNull();
    expect(requests.find((r) => r.url.pathname.endsWith('/oauth/token'))?.headers.get('authorization')).toBeNull();
    open();
    await signingIn;
  });

  it('a refresh writes no tokens when the stored session user is no longer this tab\'s', async () => {
    const auth = await signedInAs('u1');
    LocalStorage.set('sessionUser', { id: 'u2', accessToken: tokenB });
    server.use(http.post(`${HOST}/oauth/token`, () => HttpResponse.json(tokensFor(tokenA + 'z'))));

    await auth.refreshOauthToken().catch(() => {});

    expect(auth.accessToken).toBe(tokenA);
    expect(LocalStorage.getItem('accessToken')).toBe(tokenA);
  });

  it('does not write the cache of a session whose user does not own it', async () => {
    await signedInAs('u1');
    await db.keyValue.put({ key: 'cacheOwner', value: 'u2' });
    reply('get', 'accounts', [account('a1')]);

    await useAccountsStore().getAccounts(true);

    expect(await db.accounts.count()).toBe(0);
  });

  it('tells other tabs the new identity before the previous cache is purged', async () => {
    await signedInAs('u1');
    await cacheOfU1();
    const order: string[] = [];
    const setJSON = Storage.setJSON.bind(Storage);
    vi.spyOn(Storage, 'setJSON').mockImplementation((key: string, value: object) => {
      if (key === 'sessionUser') order.push('identity');
      setJSON(key, value);
    });
    const clear = db.accounts.clear.bind(db.accounts);
    vi.spyOn(db.accounts, 'clear').mockImplementation(async () => {
      order.push('purge');
      await clear();
    });
    reply('get', 'me', userOf('u2'));
    reply('get', 'transaction-names', []);
    reply('get', 'settings', {});

    await useUserStore().getCurrentUser();

    expect(order).toContain('purge');
    expect(order.indexOf('identity')).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('identity')).toBeLessThan(order.indexOf('purge'));
  });

  it('does not read a cached user when /me cannot confirm the identity of a sign-in', async () => {
    await signedInAs('u1');
    await db.accounts.put(account('a1') as never);
    useAuthStore().sessionUserId = null;
    networkError('get', 'me');

    // With no stored user to fall back on, the failure is passed on, as before. No cache is read.
    await expect(useUserStore().getCurrentUser()).rejects.toThrow();
    expect(useUserStore().user).toBeNull();
    expect(await db.accounts.count()).toBe(1);
  });

  it('offline, uses the stored user only while the cache belongs to the same user', async () => {
    await signedInAs('u1');
    useSyncStore().setOnlineState(false);
    expect(await useUserStore().getCurrentUser()).toMatchObject({ id: 'u1' });

    await db.keyValue.put({ key: 'cacheOwner', value: 'u2' });
    useUserStore().user = null;
    expect(await useUserStore().getCurrentUser()).toBeNull();
  });

  it('does not read cached accounts before the session user is confirmed', async () => {
    const auth = await signedInAs('u1');
    auth.sessionUserId = null;
    await db.accounts.put(account('old-1') as never);
    networkError('get', 'accounts');

    const accounts = await useAccountsStore().getAccounts(false);

    expect(accounts).toEqual([]);
    expect(useAccountsStore().accounts).toEqual([]);
  });
});

describe('state after a session ends during a cache write (BAL-51 review)', () => {
  // Holds the n-th cache transaction until the test lets it start, so the session can end while
  // the store waits for its cache write. (Holding inside the IndexedDB transaction would end it.)
  function holdTransaction(n: number) {
    const original = db.transaction.bind(db) as (...args: unknown[]) => Promise<unknown>;
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    let reached!: () => void;
    const atWrite = new Promise<void>((resolve) => { reached = resolve; });
    let calls = 0;
    vi.spyOn(db, 'transaction').mockImplementation((async (...args: unknown[]) => {
      calls += 1;
      if (calls === n) {
        reached();
        await held;
      }
      return original(...args);
    }) as never);
    return { atWrite, release };
  }

  it('getAccounts does not set the accounts of a session that ended during the cache write', async () => {
    await signedInAs('u1');
    reply('get', 'accounts', [account('a1')]);
    const write = holdTransaction(2);

    const loading = useAccountsStore().getAccounts(true);
    await write.atWrite;
    await useAuthStore().logout();
    write.release();
    await loading;

    expect(useAccountsStore().accounts).toEqual([]);
  });

  it('getAccountTransactions does not set transactions of a session that ended during the cache write', async () => {
    await signedInAs('u1');
    reply('get', 'accounts/a1/transactions', [{ id: 't1', accountId: 'a1' }]);
    const write = holdTransaction(2);

    const loading = useAccountsStore().getAccountTransactions({ accountId: 'a1', params: {} as never });
    await write.atWrite;
    await useAuthStore().logout();
    write.release();
    await loading;

    expect(useAccountsStore().transactionsByAccount).toEqual([]);
  });

  it('createTransaction keeps the change queued for its user and sends nothing when the session ended during the optimistic write', async () => {
    await signedInAs('u1');
    const write = holdTransaction(1);

    const creating = useAccountsStore().createTransaction({ id: 't7', accountId: 'a1', amount: 5 } as never);
    await write.atWrite;
    await useAuthStore().logout();
    write.release();
    await creating;

    expect(useAccountsStore().transactionsByAccount).toEqual([]);
    expect(sent().filter((r) => r === 'POST /transactions')).toEqual([]);
    expect(await getPendingOps('u1')).toHaveLength(1);
  });

  it('fetchTransactionNames does not set names of a session that ended during the cache write', async () => {
    await signedInAs('u1');
    reply('get', 'transaction-names', [{ id: 'n1', name: 'Rent' }]);
    const write = holdTransaction(1);

    const loading = useTransactionsStore().fetchTransactionNames();
    await write.atWrite;
    await useAuthStore().logout();
    write.release();
    await loading;

    expect(useTransactionsStore().transactionNames).toEqual([]);
  });
});
