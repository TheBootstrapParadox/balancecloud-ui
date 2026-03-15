import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from 'src/services/localDb';

vi.mock('src/api/index', () => ({
  default: {
    post: vi.fn()
  }
}));

vi.mock('src/router/index', () => ({
  default: { replace: vi.fn() }
}));

vi.mock('src/utils/jwt', () => ({
  default: () => null
}));

import authModule from 'src/store/auth';

function makeCtx(overrides = {}) {
  return {
    commit: vi.fn(),
    dispatch: vi.fn(),
    state: {
      accessToken: null,
      refreshToken: null,
      expiresIn: null,
      timeoutCountdown: null
    },
    getters: { token: null, refreshToken: null },
    ...overrides
  };
}

describe('auth store – token IndexedDB persistence', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await db.keyValue.clear();
  });

  it('writes accessToken and refreshToken to IndexedDB in setAuthTokens', async () => {
    const ctx = makeCtx();

    await authModule.actions.setAuthTokens(ctx, {
      accessToken: 'access-123',
      refreshToken: 'refresh-456',
      expiresIn: 3600
    });

    const accessEntry = await db.keyValue.get('accessToken');
    const refreshEntry = await db.keyValue.get('refreshToken');

    expect(accessEntry?.value).toBe('access-123');
    expect(refreshEntry?.value).toBe('refresh-456');
  });

  it('commits tokens to Vuex state in setAuthTokens', async () => {
    const ctx = makeCtx();

    await authModule.actions.setAuthTokens(ctx, {
      accessToken: 'access-abc',
      refreshToken: 'refresh-def',
      expiresIn: 7200
    });

    expect(ctx.commit).toHaveBeenCalledWith('SET_ACCESS_TOKEN', 'access-abc');
    expect(ctx.commit).toHaveBeenCalledWith('SET_REFRESH_TOKEN', 'refresh-def');
    expect(ctx.commit).toHaveBeenCalledWith('SET_ACCESS_TOKEN_EXPIRY', 7200);
  });

  it('reads refreshToken from IndexedDB in fetchStoredToken when token is expired', async () => {
    await db.keyValue.put({ key: 'refreshToken', value: 'stored-refresh' });

    const ctx = makeCtx({
      getters: { token: null, refreshToken: null }
    });

    await authModule.actions.fetchStoredToken(ctx, false);

    // Should commit the stored token and attempt to refresh
    expect(ctx.commit).toHaveBeenCalledWith('SET_REFRESH_TOKEN', 'stored-refresh');
    expect(ctx.dispatch).toHaveBeenCalledWith('refreshOauthToken');
  });

  it('clears all IndexedDB tables on logout including keyValue', async () => {
    await db.keyValue.put({ key: 'accessToken', value: 'tok-1' });
    await db.keyValue.put({ key: 'refreshToken', value: 'ref-1' });
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark' } });
    await db.accounts.put({ id: 'acc-1', accountTypeId: 1, name: 'Checking' });

    const ctx = makeCtx();
    await authModule.actions.logout(ctx);

    expect(await db.keyValue.count()).toBe(0);
    expect(await db.accounts.count()).toBe(0);
  });

  it('throws when setAuthTokens receives no data', async () => {
    const ctx = makeCtx();

    await expect(authModule.actions.setAuthTokens(ctx, null))
      .rejects.toThrow('An unexpected error occurred after sign-in.');
  });
});
