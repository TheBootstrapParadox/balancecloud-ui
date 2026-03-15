import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from 'src/services/localDb';

vi.mock('src/api/index', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn()
  }
}));

vi.mock('quasar', async (importOriginal) => {
  const actual = await importOriginal<typeof import('quasar')>();
  return {
    ...actual,
    Dark: { set: vi.fn() }
  };
});

import api from 'src/api/index';
import settingsModule from 'src/store/settings';

function makeCtx(overrides = {}) {
  return {
    commit: vi.fn(),
    dispatch: vi.fn(),
    state: { settings: {}, whatsNewAppVersion: null },
    getters: {},
    ...overrides
  };
}

describe('settings store – local-first behaviour', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await db.keyValue.clear();
  });

  it('reads settings from IndexedDB when available and skips API', async () => {
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark', showFuture: '1' } });

    const ctx = makeCtx();
    const result = await settingsModule.actions.fetchSettings(ctx, false);

    expect(api.get).not.toHaveBeenCalled();
    expect(ctx.commit).toHaveBeenCalledWith('SAVE_SETTING', { key: 'darkTheme', value: 'Dark' });
    expect(result).toMatchObject({ darkTheme: 'Dark' });
  });

  it('converts showFuture string to boolean when loading from IndexedDB', async () => {
    await db.keyValue.put({ key: 'settings', value: { showFuture: '1' } });

    const ctx = makeCtx();
    await settingsModule.actions.fetchSettings(ctx, false);

    expect(ctx.commit).toHaveBeenCalledWith('SAVE_SETTING', { key: 'showFuture', value: true });
  });

  it('fetches from API when IndexedDB is empty and persists to IndexedDB', async () => {
    const apiSettings = { darkTheme: 'Light', defaultAccount: 'acc-1' };
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({ data: apiSettings });

    const ctx = makeCtx();
    await settingsModule.actions.fetchSettings(ctx, false);

    expect(api.get).toHaveBeenCalledWith('/settings');

    // Persisted to IndexedDB after fetching
    const stored = await db.keyValue.get('settings');
    expect(stored).toBeDefined();
  });

  it('forces API fetch and updates IndexedDB when force=true', async () => {
    // Pre-populate IndexedDB with stale data
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark' } });

    const apiSettings = { darkTheme: 'Light' };
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({ data: apiSettings });

    const ctx = makeCtx();
    await settingsModule.actions.fetchSettings(ctx, true);

    // Should have fetched from API even though IndexedDB had data
    expect(api.get).toHaveBeenCalledWith('/settings');
  });

  it('persists updated setting to IndexedDB after saveSetting', async () => {
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({});

    const ctx = makeCtx({
      state: { settings: { darkTheme: 'Dark' }, whatsNewAppVersion: null }
    });

    await settingsModule.actions.saveSetting(ctx, { key: 'darkTheme', value: 'Light' });

    expect(ctx.commit).toHaveBeenCalledWith('SAVE_SETTING', { key: 'darkTheme', value: 'Light' });
    const stored = await db.keyValue.get('settings');
    expect(stored?.value).toMatchObject({ darkTheme: 'Light' });
  });
});
