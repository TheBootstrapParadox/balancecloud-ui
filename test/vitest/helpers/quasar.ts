// The only place the API tests know about the UI library.
// Use as: vi.mock('quasar', async () => (await import('../../helpers/quasar')).quasarMock());
import { vi } from 'vitest';

export function quasarMock() {
  const store = new Map<string, unknown>();
  return {
    Dialog: { create: vi.fn() },
    LoadingBar: { start: vi.fn(), stop: vi.fn() },
    Dark: { set: vi.fn() },
    LocalStorage: {
      has: (key: string) => store.has(key),
      getItem: (key: string) => (store.has(key) ? store.get(key) : null),
      getAll: () => Object.fromEntries(store),
      set: (key: string, value: unknown) => { store.set(key, value); },
      remove: (key: string) => { store.delete(key); },
      clear: () => { store.clear(); }
    }
  };
}
