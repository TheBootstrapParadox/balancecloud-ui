import { LocalStorage, WebStorageGetMethodReturnType } from 'quasar';

export default {
  has(prop: string): boolean {
    return LocalStorage.has(prop);
  },
  get<T = WebStorageGetMethodReturnType>(prop: string): T {
    if (prop) {
      return <T>LocalStorage.getItem(prop);
    }
    return <T>LocalStorage.getAll();
  },
  getJSON<T = Record<string, unknown>>(prop: string): T {
    const val: WebStorageGetMethodReturnType = LocalStorage.getItem(prop);
    try {
      if (typeof val === 'string') return JSON.parse(val);
      return <T>val;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      console.warn(`Storage.${prop} not JSON`);
      return <T>val;
    }
  },
  set(prop: string, value: string): void {
    LocalStorage.set(prop, value);
  },
  setJSON(prop: string, value: object): void {
    LocalStorage.set(prop, value);
  },
  remove(prop: string): void {
    LocalStorage.remove(prop);
  }
};
