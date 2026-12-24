// The only place the API tests know about the UI pieces the app's code calls.
// Use as: vi.mock('src/ui/dialog', async () => (await import('../../helpers/ui-api')).dialogMock());
import { vi } from 'vitest';
import Storage from 'src/utils/storage';

export const dialogMock = () => ({ Dialog: { create: vi.fn() } });
export const loadingBarMock = () => ({ LoadingBar: { start: vi.fn(), stop: vi.fn() } });
export const darkMock = () => ({ Dark: { set: vi.fn() } });

/** The app's stored preferences, as a test reads and writes them. */
export const LocalStorage = {
  clear: () => window.localStorage.clear(),
  getItem: (key: string) => (Storage.has(key) ? Storage.get(key) : null),
  set: (key: string, value: unknown) => Storage.setJSON(key, value as object)
};
