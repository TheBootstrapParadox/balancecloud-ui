// The only file in the component tests that knows which UI library the app uses.
// Import it first in a test file: it points the app's router at the test router.
import { mount, flushPromises, config } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import {
  createMemoryHistory, createRouter, type Router
} from 'vue-router';
import {
  Quasar, Dialog, Notify, LoadingBar, LocalStorage, Dark,
  QLayout, QPageContainer
} from 'quasar';
import {
  defineComponent, h, nextTick, type Component
} from 'vue';
import { afterEach, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import components from 'src/components/000-components';
import messages from 'src/utils/messages';
import { db } from 'src/services/localDb';
import { useApiServer } from './server';

export * from './server';
export { flushPromises };

const current = vi.hoisted(() => ({ router: null as null | Router }));

// Stores and the API client import the app router directly.
const appRouter = vi.hoisted(() => {
  const proxy = new Proxy({}, {
    get: (_, key) => {
      const value = (current.router as unknown as Record<string | symbol, unknown>)[key];
      return typeof value === 'function' ? value.bind(current.router) : value;
    }
  });
  return { default: proxy };
});
vi.mock('src/router', () => appRouter);
vi.mock('src/router/index', () => appRouter);

const Blank = defineComponent({ render: () => null });
const paths = [
  '/', '/signin', '/forgotpassword', '/signup', '/contact', '/app',
  '/app/whats-new', '/app/accounts', '/app/accounts/detail/:accountId?',
  '/app/accounts/:accountId', '/app/accounts/:accountId/transactions/:transactionId?',
  '/app/accounts/:accountId/totals', '/app/recurring-transactions',
  '/app/recurring-transactions/transactions/:recurringTransactionId?',
  '/app/settings', '/app/contact', '/:pathMatch(.*)*'
];

const mounted: { unmount: () => void }[] = [];

// The module's default export is a Vue plugin that provides the messages object.
// A test that replaces the module may hand over the object itself.
const messaging = typeof messages === 'function'
  ? { install: messages as unknown as (app: unknown) => void }
  : { install: (app: { provide: (k: string, v: unknown) => void }) => app.provide('messages', messages) };

/** Call once per test file: mock server, empty storage, clean DOM. */
export function useApp() {
  useApiServer();
  beforeEach(async () => {
    LocalStorage.clear();
    await Promise.all(db.tables.map((table) => table.clear()));
    setViewport('desktop');
  });
  afterEach(() => {
    mounted.splice(0).forEach((wrapper) => wrapper.unmount());
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
}

export function setViewport(size: 'phone' | 'desktop') {
  const [width, height] = size === 'phone' ? [390, 800] : [1440, 900];
  (window as unknown as { happyDOM: { setViewport: (v: object) => void } })
    .happyDOM.setViewport({ width, height });
}

export interface MountOptions {
  /** Where the router is when the component mounts. */
  route?: string;
  props?: Record<string, unknown>;
  slots?: Record<string, string>;
  /** Wrap in the page layout a view needs. */
  page?: boolean;
  viewport?: 'phone' | 'desktop';
  /** Set up stores before mounting. */
  setup?: () => void | Promise<void>;
}

export async function mountWithApp(component: Component, options: MountOptions = {}) {
  setViewport(options.viewport ?? 'desktop');
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);

  const router = createRouter({
    history: createMemoryHistory(),
    routes: paths.map((path) => ({ path, component: Blank }))
  });
  current.router = router;
  router.push(options.route ?? '/');
  await router.isReady();

  await options.setup?.();

  const target = options.page
    ? defineComponent({
      render: () => h(QLayout, { view: 'hHh lpR fFf' }, {
        default: () => h(QPageContainer, null, {
          default: () => h(component, options.props, options.slots as never)
        })
      })
    })
    : component;

  const wrapper = mount(target, {
    attachTo: document.body,
    props: options.page ? undefined : options.props,
    slots: options.page ? undefined : options.slots,
    global: {
      plugins: [
        [Quasar, {
          plugins: {
            Dialog, Notify, LoadingBar, LocalStorage, Dark
          }
        }],
        pinia,
        router,
        messaging as never
      ],
      components
    }
  });
  mounted.push(wrapper);
  await nextTick();
  await flushPromises();
  return { wrapper, router, pinia };
}

config.global.renderStubDefaultSlot = true;
