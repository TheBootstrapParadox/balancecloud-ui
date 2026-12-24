import {
  describe, it, expect, vi, beforeEach
} from 'vitest';
import 'fake-indexeddb/auto';
import { setActivePinia, createPinia } from 'pinia';
import { Dialog } from 'src/ui/dialog';
import { LoadingBar } from 'src/ui/loadingBar';
import { http, HttpResponse } from 'msw';
import { AxiosError, type AxiosDefaults } from 'axios';
import {
  useApiServer, server, reply, networkError, requests, takeUnhandled, BASE, HOST
} from '../../helpers/server';
import api from 'src/api/index';
import Router from 'src/router';
import { useAuthStore } from 'src/stores/authStore';
import { useUserStore } from 'src/stores/userStore';

vi.mock('src/ui/dialog', async () => (await import('../../helpers/ui-api')).dialogMock());
vi.mock('src/ui/loadingBar', async () => (await import('../../helpers/ui-api')).loadingBarMock());
vi.mock('src/router', () => ({ default: { replace: vi.fn(), currentRoute: { value: { path: '/' } } } }));
vi.mock('src/router/index', () => ({ default: { replace: vi.fn(), currentRoute: { value: { path: '/' } } } }));

// Keep a handle on the client's axios instance, to shorten its 10 second timeout.
const client = vi.hoisted(() => ({ instance: null as null | { defaults: AxiosDefaults } }));
vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>();
  const { default: axios } = actual;
  return {
    ...actual,
    default: {
      ...axios,
      create: (config: Parameters<typeof axios.create>[0]) => {
        const instance = axios.create(config);
        client.instance = instance;
        return instance;
      }
    }
  };
});

useApiServer();

const onRoute = (path: string) => { Router.currentRoute.value.path = path; };

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  onRoute('/app/accounts');
});

describe('the mock server', () => {
  it('records a request that has no mock, so the test fails and names it', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(api.get('/nothing')).rejects.toThrow();
    expect(takeUnhandled()).toEqual([`GET ${BASE}/nothing`]);
    error.mockRestore();
  });
});

describe('request handling', () => {
  it('sends JSON headers and no Authorization when signed out', async () => {
    reply('get', 'me');
    await api.get('/me');
    expect(requests[0]?.headers.get('accept')).toBe('application/json');
    expect(requests[0]?.headers.get('authorization')).toBeNull();
  });

  it('sends the access token when signed in', async () => {
    useAuthStore().accessToken = 'abc';
    reply('get', 'me');
    await api.get('/me');
    expect(requests[0]?.headers.get('authorization')).toBe('Bearer abc');
  });

  it('starts and stops the loading bar on success and on failure', async () => {
    reply('get', 'me');
    await api.get('/me');
    reply('get', 'me', {}, 500);
    await expect(api.get('/me')).rejects.toThrow();
    expect(LoadingBar.start).toHaveBeenCalledTimes(2);
    expect(LoadingBar.stop).toHaveBeenCalledTimes(2);
  });
});

describe('request errors', () => {
  it('stops the loading bar and passes the error on', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    // Only reachable if an earlier interceptor fails, so call the handler itself.
    const { handlers } = (client.instance as unknown as {
      interceptors: { request: { handlers: { rejected: (e: Error) => Promise<never> }[] } }
    }).interceptors.request;
    await expect(handlers[0]!.rejected(new Error('bad config'))).rejects.toThrow('bad config');
    expect(LoadingBar.stop).toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('response errors', () => {
  it('explains a timeout in a dialog', async () => {
    const { defaults } = client.instance!;
    expect(defaults.timeout).toBe(10_000);
    // The mock server cannot make XMLHttpRequest time out, so the transport
    // raises the error axios raises when it does.
    const { adapter } = defaults;
    defaults.adapter = async (config) => {
      throw new AxiosError('timeout of 10000ms exceeded', 'ECONNABORTED', config);
    };
    await expect(api.get('/me')).rejects.toThrow('unexpected network error');
    defaults.adapter = adapter;
    expect(Dialog.create).toHaveBeenCalledOnce();
  });

  it('explains an unavailable server (503) in a dialog', async () => {
    reply('get', 'me', {}, 503);
    await expect(api.get('/me')).rejects.toThrow('unavailable right now');
    expect(Dialog.create).toHaveBeenCalledOnce();
  });

  it('passes other server errors to the caller', async () => {
    reply('get', 'me', { message: 'Nope' }, 422);
    await expect(api.get('/me')).rejects.toMatchObject({ response: { status: 422 } });
    expect(Dialog.create).not.toHaveBeenCalled();
  });

  it('passes a dropped connection to the caller', async () => {
    networkError('get', 'me');
    await expect(api.get('/me')).rejects.toMatchObject({ message: expect.any(String) });
  });
});

describe('expired access token (401)', () => {
  const tokens = { accessToken: 'new-token', refreshToken: 'new-refresh', expiresIn: 3600 };

  function signedIn() {
    const auth = useAuthStore();
    auth.accessToken = 'old-token';
    auth.refreshToken = 'refresh';
    vi.spyOn(auth, 'countDownTokenExpiry').mockImplementation(() => {});
    return auth;
  }

  it('refreshes the token and retries with the new one', async () => {
    signedIn();
    server.use(http.get(`${BASE}/me`, ({ request }) => (
      request.headers.get('authorization') === 'Bearer new-token'
        ? HttpResponse.json({ id: 'u1' })
        : HttpResponse.json({}, { status: 401 })
    )));
    reply('post', `${HOST}/oauth/token`, tokens);

    const response = await api.get('/me');

    expect(response.data).toEqual({ id: 'u1' });
    expect(requests.map((r) => r.method)).toEqual(['GET', 'POST', 'GET']);
    expect(requests[1]?.body).toMatchObject({ grant_type: 'refresh_token', refresh_token: 'refresh' });
  });

  it('gives the caller the error when the refresh is rejected', async () => {
    signedIn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    reply('get', 'me', {}, 401);
    reply('post', `${HOST}/oauth/token`, { error: 'invalid_grant' }, 400);

    await expect(api.get('/me')).rejects.toThrow('username and/or password');
    warn.mockRestore();
  });

  // BAL-9: a refused refresh must sign the user out on any page, not only public ones.
  it('signs out when the refresh is rejected on a signed-in page', async () => {
    const auth = signedIn();
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    reply('get', 'me', {}, 401);
    reply('post', `${HOST}/oauth/token`, { error: 'invalid_grant' }, 400);

    await api.get('/me').catch(() => {});

    warn.mockRestore();
    expect(logout).toHaveBeenCalled();
  });

  it.each(['/signin', '/signup', '/forgotpassword', '/contact'])(
    'signs out when the refresh is rejected on %s',
    async (path) => {
      const auth = signedIn();
      const logout = vi.spyOn(auth, 'logout').mockResolvedValue();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      onRoute(path);
      reply('get', 'me', {}, 401);
      reply('post', `${HOST}/oauth/token`, { error: 'invalid_grant' }, 400);

      await expect(api.get('/me')).rejects.toThrow();

      expect(logout).toHaveBeenCalled();
      warn.mockRestore();
    }
  );

  it('signs out on a public page when there is no refresh token', async () => {
    const logout = vi.spyOn(useAuthStore(), 'logout').mockResolvedValue();
    onRoute('/signin');
    reply('get', 'me', {}, 401);
    await expect(api.get('/me')).rejects.toThrow();
    expect(logout).toHaveBeenCalledOnce();
  });

  // BAL-10: with no refresh token the 401 must reject, not resolve as a response.
  it('rejects when there is no refresh token', async () => {
    reply('get', 'me', {}, 401);
    await expect(api.get('/me')).rejects.toBeDefined();
  });

  it('refreshes at most once when the retried request is refused too', async () => {
    signedIn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    reply('get', 'me', {}, 401);
    reply('post', `${HOST}/oauth/token`, tokens);

    await api.get('/me').catch(() => {});

    warn.mockRestore();
    expect(requests.filter((r) => r.method === 'POST')).toHaveLength(1);
  });

  it.each([
    ['a dropped connection', () => networkError('post', `${HOST}/oauth/token`)],
    ['a 500 from the token endpoint', () => reply('post', `${HOST}/oauth/token`, {}, 500)],
    ['a 429 from the token endpoint', () => reply('post', `${HOST}/oauth/token`, {}, 429)]
  ])('keeps the session when the refresh fails with %s', async (_, setup) => {
    const auth = signedIn();
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    reply('get', 'me', {}, 401);
    setup();

    await expect(api.get('/me')).rejects.toThrow();

    expect(logout).not.toHaveBeenCalled();
    expect(auth.accessToken).toBe('old-token');
    warn.mockRestore();
  });

  it('signs out when the token endpoint refuses the refresh token with 401', async () => {
    const auth = signedIn();
    const logout = vi.spyOn(auth, 'logout').mockResolvedValue();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    reply('get', 'me', {}, 401);
    reply('post', `${HOST}/oauth/token`, { error: 'invalid_grant' }, 401);

    await expect(api.get('/me')).rejects.toThrow();

    expect(logout).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('shares one refresh between requests that fail together', async () => {
    signedIn();
    server.use(http.get(`${BASE}/me`, ({ request }) => (
      request.headers.get('authorization') === 'Bearer new-token'
        ? HttpResponse.json({ id: 'u1' })
        : HttpResponse.json({}, { status: 401 })
    )));
    reply('post', `${HOST}/oauth/token`, tokens);

    const [first, second] = await Promise.all([api.get('/me'), api.get('/me')]);

    expect(first.data).toEqual({ id: 'u1' });
    expect(second.data).toEqual({ id: 'u1' });
    expect(requests.filter((r) => r.method === 'POST')).toHaveLength(1);
  });

  it('retries with the new access token when it changed while the request was in flight', async () => {
    const auth = signedIn();
    const refresh = vi.spyOn(auth, 'refreshOauthToken');
    server.use(http.get(`${BASE}/me`, ({ request }) => {
      if (request.headers.get('authorization') === 'Bearer old-token') {
        auth.accessToken = 'new-token';
        return HttpResponse.json({}, { status: 401 });
      }
      return HttpResponse.json({ id: 'u1' });
    }));

    const response = await api.get('/me');

    expect(response.data).toEqual({ id: 'u1' });
    expect(refresh).not.toHaveBeenCalled();
    expect(requests.filter((r) => r.method === 'POST')).toHaveLength(0);
  });

  it('discards a refresh that finishes after sign-out', async () => {
    const auth = signedIn();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    server.use(http.post(`${HOST}/oauth/token`, async () => {
      await gate;
      return HttpResponse.json(tokens);
    }));

    const refreshing = auth.refreshOauthToken();
    await auth.logout();
    release();

    await expect(refreshing).rejects.toThrow();
    expect(auth.accessToken).toBeNull();
    expect(auth.refreshToken).toBeNull();
  });

  it('starts a new refresh after sign-out instead of joining the old one', async () => {
    const auth = signedIn();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let posts = 0;
    server.use(http.post(`${HOST}/oauth/token`, async () => {
      posts += 1;
      if (posts === 1) await gate;
      return HttpResponse.json(tokens);
    }));

    auth.refreshOauthToken().catch(() => {});
    await vi.waitFor(() => expect(posts).toBe(1));
    await auth.logout();
    release();
    auth.refreshToken = 'new-refresh';
    await auth.refreshOauthToken();

    expect(posts).toBe(2);
    expect(auth.accessToken).toBe('new-token');
  });

  it('does not let a refresh that finishes during a sign-in overwrite the new session', async () => {
    const auth = signedIn();
    vi.spyOn(useUserStore(), 'getCurrentUser').mockResolvedValue();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    server.use(http.post(`${HOST}/oauth/token`, async () => {
      await gate;
      return HttpResponse.json(tokens);
    }));
    reply('post', 'authenticate', { accessToken: 'signed-in-token' });

    const refreshing = auth.refreshOauthToken().catch(() => {});
    await auth.authenticate('provider-token');
    release();
    await refreshing;

    expect(auth.accessToken).toBe('signed-in-token');
  });

  it('stops the refresh countdown on sign-out', async () => {
    const auth = signedIn();
    auth.timeoutCountdown = setTimeout(() => {}, 60_000);

    await auth.logout();

    expect(auth.timeoutCountdown).toBeNull();
  });

  it('rejects a request sent before a sign-out instead of retrying it with the next session token', async () => {
    const auth = signedIn();
    let seen!: () => void;
    const sent = new Promise<void>((resolve) => { seen = resolve; });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    server.use(http.get(`${BASE}/me`, async ({ request }) => {
      if (request.headers.get('authorization') === 'Bearer old-token') {
        seen();
        await gate;
        return HttpResponse.json({}, { status: 401 });
      }
      return HttpResponse.json({ id: 'other' });
    }));
    vi.spyOn(useUserStore(), 'getCurrentUser').mockResolvedValue();
    reply('post', 'authenticate', { accessToken: 'other-user-token' });

    const pending = api.get('/me');
    await sent;
    await auth.logout();
    await auth.authenticate('provider-token');
    auth.refreshToken = 'other-refresh';
    release();

    await expect(pending).rejects.toThrow();
    expect(requests.some((r) => r.url.pathname === '/oauth/token')).toBe(false);
  });

  // BAL-8: Passport answers an expired or revoked refresh token with 401.
  // The interceptor treats that as another expired access token and refreshes
  // again, without end.
  it('asks for a new token only once when the refresh itself returns 401', async () => {
    signedIn();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    let refreshes = 0;
    reply('get', 'me', {}, 401);
    server.use(http.post(`${HOST}/oauth/token`, () => {
      refreshes += 1;
      // Stop the loop after a few turns so the test can end.
      return HttpResponse.json({}, { status: refreshes < 5 ? 401 : 400 });
    }));

    await api.get('/me').catch(() => {});

    warn.mockRestore();
    expect(refreshes).toBe(1);
  });
});

describe('query strings', () => {
  it('joins list values with commas and drops nulls', async () => {
    reply('get', 'accounts', []);
    await api.getAccounts({ with: ['balance', 'accountType'], page: 2, search: null } as never);
    expect(requests[0]?.url.search).toBe('?with=balance,accountType&page=2');
  });

  it('adds nothing when there are no values', async () => {
    reply('get', 'accounts', []);
    await api.getAccounts({} as never);
    expect(requests[0]?.url.search).toBe('');
  });

  // BAL-11: values are not URL-encoded, so "&" or "#" breaks the query.
  it('encodes values', async () => {
    reply('get', 'accounts', []);
    await api.getAccounts({ search: 'A&B' } as never);
    expect(requests[0]?.url.searchParams.get('search')).toBe('A&B');
  });

  it('always asks for notes with account transactions', async () => {
    reply('get', 'accounts/a1/transactions', []);
    await api.getAccountTransactions('a1', {} as never);
    await api.getAccountTransactions('a1', { with: ['category'] } as never);
    expect(requests.map((r) => r.url.search)).toEqual(['?with=notes', '?with=category,notes']);
  });
});

describe('named methods', () => {
  const body = { name: 'x' };
  const cases: [string, () => Promise<unknown>, Parameters<typeof reply>[0], string, unknown][] = [
    ['post', () => api.post('things', body), 'post', 'things', body],
    ['put', () => api.put('things/1', body), 'put', 'things/1', body],
    ['patch', () => api.patch('things/1', body), 'patch', 'things/1', body],
    ['delete', () => api.delete('things/1'), 'delete', 'things/1', undefined],
    ['getRecurringTransactions', () => api.getRecurringTransactions(), 'get', 'recurring-transactions', undefined],
    ['getRecurringTransaction', () => api.getRecurringTransaction('7'), 'get', 'recurring-transactions/7', undefined],
    ['createRecurringTransaction', () => api.createRecurringTransaction(body), 'post', 'recurring-transactions', body],
    ['updateRecurringTransaction', () => api.updateRecurringTransaction('7', body), 'put', 'recurring-transactions/7', body],
    ['deleteRecurringTransaction', () => api.deleteRecurringTransaction('7'), 'delete', 'recurring-transactions/7', undefined],
    ['deleteMe', () => api.deleteMe(), 'delete', 'me', undefined]
  ];

  it.each(cases)('%s calls the right endpoint', async (_, call, method, path, sent) => {
    reply(method, path);
    await call();
    expect(requests[0]?.method).toBe(method.toUpperCase());
    expect(requests[0]?.url.pathname).toBe(`/api/v1/${path}`);
    expect(requests[0]?.body).toEqual(sent);
  });

  it('getAccountBalance returns only the balance', async () => {
    reply('get', 'accounts/a1', { id: 'a1', balance: { amount: 5 } });
    await expect(api.getAccountBalance('a1')).resolves.toEqual({ data: { amount: 5 } });
    expect(requests[0]?.url.search).toBe('?with=balance');
  });
});
