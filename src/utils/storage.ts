// Preferences and the session kept in localStorage.
//
// Releases before 3.1 wrote each value with a type prefix, such as "__q_strn|abc".
// Those values are converted the first time they are read. Text is now stored as
// it is and everything else as JSON.

const LEGACY = /^__q_(date|expr|numb|bool|strn|objt)\|/;

function fromLegacy(type: string, body: string): unknown {
  switch (type) {
    case 'numb': return Number(body);
    case 'bool': return body === '1';
    case 'objt': return JSON.parse(body);
    case 'date': return new Date(Number(body));
    default: return body;
  }
}

const encode = (value: unknown): string => (typeof value === 'string' ? value : JSON.stringify(value));

function read(key: string): unknown {
  const raw = window.localStorage.getItem(key);
  if (raw === null) return null;
  const legacy = LEGACY.exec(raw);
  if (legacy) {
    const value = fromLegacy(legacy[1], raw.slice(legacy[0].length));
    window.localStorage.setItem(key, encode(value));
    return value;
  }
  if (raw.startsWith('{') || raw.startsWith('[')) {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}

export default {
  has(prop: string): boolean {
    return window.localStorage.getItem(prop) !== null;
  },
  get<T = unknown>(prop: string): T {
    return <T>read(prop);
  },
  getJSON<T = Record<string, unknown>>(prop: string): T {
    const val = read(prop);
    try {
      if (typeof val === 'string') return JSON.parse(val);
      return <T>val;
    } catch {
      console.warn(`Storage.${prop} not JSON`);
      return <T>val;
    }
  },
  set(prop: string, value: string): void {
    window.localStorage.setItem(prop, encode(value));
  },
  setJSON(prop: string, value: object): void {
    window.localStorage.setItem(prop, encode(value));
  },
  remove(prop: string): void {
    window.localStorage.removeItem(prop);
  }
};
