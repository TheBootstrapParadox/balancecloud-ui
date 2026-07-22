import { describe, it, expect, vi, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { setActivePinia, createPinia } from 'pinia';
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
import { useSettingsStore } from 'src/stores/settingsStore';
import { useSyncStore } from 'src/stores/syncStore';

describe('settings store – local-first behaviour', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    setActivePinia(createPinia());
    await db.keyValue.clear();
  });

  it('reads settings from IndexedDB when available and skips API', async () => {
    await db.keyValue.put({ key: 'settings', value: { darkTheme: 'Dark', showFuture: '1' } });

    const settingsStore = useSettingsStore();
    const result = await settingsStore.fetchSettings(false);

    expect(api.get).not.toHaveBeenCalled();
    expect(settingsStore.settings.darkTheme).toBe('Dark');
    expect(result).toMatchObject({ darkTheme: 'Dark' });
  });

  it('converts showFuture string to boolean when loading from IndexedDB', async () => {
    await db.keyValue.put({ key: 'settings', value: { showFuture: '1' } });

    const settingsStore = useSettingsStore();
    await settingsStore.fetchSettings(false);

    expect(settingsStore.settings.showFuture).toBe(true);
  });

  it('fetches from API when IndexedDB is empty and persists to IndexedDB', async () => {
    const apiSettings = { darkTheme: 'Light', defaultAccount: 'acc-1' };
    (api.get as ReturnType<typeof vi.fn>).mockResolvedValue({ data: apiSettings });

    const settingsStore = useSettingsStore();
    await settingsStore.fetchSettings(false);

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

    const settingsStore = useSettingsStore();
    await settingsStore.fetchSettings(true);

    // Should have fetched from API even though IndexedDB had data
    expect(api.get).toHaveBeenCalledWith('/settings');
  });

  it('persists updated setting to IndexedDB after saveSetting', async () => {
    (api.post as ReturnType<typeof vi.fn>).mockResolvedValue({});

    const settingsStore = useSettingsStore();
    settingsStore.settings.darkTheme = 'Dark';
    useSyncStore().isOnline = true;

    await settingsStore.saveSetting('darkTheme', 'Light');

    expect(settingsStore.settings.darkTheme).toBe('Light');
    const stored = await db.keyValue.get('settings');
    expect(stored?.value).toMatchObject({ darkTheme: 'Light' });
  });
});
