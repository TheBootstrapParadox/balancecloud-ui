import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { setActivePinia, createPinia } from 'pinia';
import { db } from 'src/services/localDb';
import api from 'src/api/index';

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

import { useAuthStore } from 'src/stores/authStore';

describe('auth store – token IndexedDB persistence', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
    await db.keyValue.clear();
  });

  it('writes accessToken and refreshToken to IndexedDB in setAuthTokens', async () => {
    const authStore = useAuthStore();
    vi.spyOn(authStore, 'countDownTokenExpiry').mockImplementation(() => {});

    await authStore.setAuthTokens({
      accessToken: 'access-123',
      refreshToken: 'refresh-456',
      expiresIn: 3600
    });

    const accessEntry = await db.keyValue.get('accessToken');
    const refreshEntry = await db.keyValue.get('refreshToken');

    expect(accessEntry?.value).toBe('access-123');
    expect(refreshEntry?.value).toBe('refresh-456');
  });

  it('sets tokens on store state in setAuthTokens', async () => {
    const authStore = useAuthStore();
    vi.spyOn(authStore, 'countDownTokenExpiry').mockImplementation(() => {});

    await authStore.setAuthTokens({
      accessToken: 'access-abc',
      refreshToken: 'refresh-def',
      expiresIn: 7200
    });

    expect(authStore.accessToken).toBe('access-abc');
    expect(authStore.refreshToken).toBe('refresh-def');
    expect(authStore.expiresIn).toBe(7200);
  });

  it('reads refreshToken from IndexedDB in fetchStoredToken when token is expired', async () => {
    await db.keyValue.put({ key: 'refreshToken', value: 'stored-refresh' });

    const authStore = useAuthStore();
    vi.spyOn(authStore, 'refreshOauthToken').mockResolvedValue(undefined);

    await authStore.fetchStoredToken(false);

    // Should set the stored token and attempt to refresh
    expect(authStore.refreshToken).toBe('stored-refresh');
    expect(authStore.refreshOauthToken).toHaveBeenCalled();
  });

  it('clears all IndexedDB tables on logout including keyValue', async () => {
    await db.keyValue.put({ key: 'accessToken', value: 'tok-1' });
    await db.keyValue.put({ key: 'refreshToken', value: 'ref-1' });
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark' } });
    await db.accounts.put({ id: 'acc-1', accountTypeId: 1, name: 'Checking' });

    const authStore = useAuthStore();
    await authStore.logout();

    expect(await db.keyValue.count()).toBe(0);
    expect(await db.accounts.count()).toBe(0);
  });

  it('throws when setAuthTokens receives no data', async () => {
    const authStore = useAuthStore();

    await expect(authStore.setAuthTokens(null))
      .rejects.toThrow('An unexpected error occurred after sign-in.');
  });

  it('refreshes the token without sending a client_secret (public client)', async () => {
    const authStore = useAuthStore();
    authStore.refreshToken = 'refresh-789';
    vi.spyOn(authStore, 'countDownTokenExpiry').mockImplementation(() => {});
    vi.mocked(api.post).mockResolvedValue({
      data: { accessToken: 'access-new', refreshToken: 'refresh-new', expiresIn: 3600 }
    });

    await authStore.refreshOauthToken();

    const [, body] = vi.mocked(api.post).mock.calls[0];
    expect(body).toMatchObject({ grant_type: 'refresh_token', refresh_token: 'refresh-789' });
    expect(body).not.toHaveProperty('client_secret');
  });
});
