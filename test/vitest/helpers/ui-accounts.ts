// Helpers for the view tests (SignIn, SignUp, ForgotPassword, ContactUs, PageContactUs,
// AccountsList, AccountDetails, Account_Transactions). Interactions that depend on the
// UI library (select menus, dialogs, swipe, infinite scroll, password reveal) live here,
// so the tests themselves only use text, roles, labels and data-testid.
import { afterEach, beforeEach, vi } from 'vitest';
import { Notify } from 'quasar';
import { flushPromises, type VueWrapper } from '@vue/test-utils';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

// Quasar builds its notification host against the app of the first mount in a file, and
// useApp() empties document.body after each test, so later notifications are not drawn.
// Every Notify.create call is therefore mirrored into a role="alert" region on the page,
// with the same text Quasar receives. Assertions read that region through bodyText().
// Quasar sets Notify.create when the plugin installs, so the mirror is installed through a
// setter: whatever Quasar assigns is wrapped.
let installedCreate: ((options: { message?: unknown }) => unknown) | undefined;
Object.defineProperty(Notify, 'create', {
  configurable: true,
  enumerable: true,
  get: () => (options: { message?: unknown }) => {
    let host = document.querySelector<HTMLElement>('[data-test-notices]');
    if (!host) {
      host = document.createElement('div');
      host.setAttribute('data-test-notices', '');
      document.body.appendChild(host);
    }
    const item = document.createElement('div');
    item.setAttribute('role', 'alert');
    item.textContent = String(options?.message);
    host.appendChild(item);
    return installedCreate?.(options);
  },
  set: (value: (options: { message?: unknown }) => unknown) => {
    installedCreate = value;
  }
});

// The app's header height is read from the page header, which the harness does not draw.
// An empty header keeps that read from failing.
beforeEach(() => {
  if (!document.querySelector('.q-header')) {
    const header = document.createElement('header');
    header.className = 'q-header';
    document.body.appendChild(header);
  }
});

// Some views load data without a catch, so a failed load surfaces as an unhandled promise
// rejection. Tests that exercise that path call absorbUnhandledRejections(); the rejections are
// returned to the test instead of failing the run, and the test asserts on what the user sees.
let restoreRejectionHandlers: (() => unknown[]) | null = null;

/** Collect unhandled rejections raised until the test ends. Returns the list (filled as they happen). */
export function absorbUnhandledRejections(): unknown[] {
  const reasons: unknown[] = [];
  const previous = process.listeners('unhandledRejection');
  process.removeAllListeners('unhandledRejection');
  const collect = (reason: unknown) => { reasons.push(reason); };
  process.on('unhandledRejection', collect);
  restoreRejectionHandlers = () => {
    process.removeListener('unhandledRejection', collect);
    previous.forEach((listener) => process.on('unhandledRejection', listener));
    return reasons;
  };
  return reasons;
}

afterEach(() => {
  restoreRejectionHandlers?.();
  restoreRejectionHandlers = null;
});

const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** Text of the whole page, including overlays rendered outside the wrapper (dialogs, notifications). */
export const bodyText = () => norm(document.body.textContent);

/** Smallest element whose normalized text matches. Accepts a string (exact) or RegExp. */
export function findByText(root: ParentNode, text: string | RegExp, selector = '*'): HTMLElement | null {
  const matches = (el: Element) => {
    const t = norm(el.textContent);
    return typeof text === 'string' ? t === text : text.test(t);
  };
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(matches);
  // Prefer the deepest match so clicks land on the label, not an ancestor card.
  return candidates.find((el) => !Array.from(el.children).some(matches)) ?? null;
}

/** Visible name of a button: its text without icon ligatures (Quasar renders icons as text). */
export function buttonName(el: Element): string {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[aria-hidden="true"], .q-icon, .q-focus-helper, .q-ripple').forEach((n) => n.remove());
  return norm(clone.textContent);
}

/** A button (native or Quasar) by its visible name. */
export function button(root: ParentNode, name: string | RegExp): HTMLElement | null {
  // Icons are drawn as text ligatures ("cancel"), so decorative icons are never buttons.
  const buttons = Array.from(root.querySelectorAll<HTMLElement>('button, [role="button"]'))
    .filter((b) => !b.matches('.q-icon, [aria-hidden="true"]'));
  return buttons.find((b) => {
    const t = buttonName(b);
    return typeof name === 'string' ? t === name : name.test(t);
  }) ?? null;
}

/** Click a button by name inside the wrapper; throws if missing so the test fails clearly. */
export async function clickButton(wrapper: VueWrapper, name: string | RegExp) {
  const el = button(wrapper.element, name);
  if (!el) throw new Error(`No button named ${String(name)}`);
  el.click();
  await flushPromises();
}

/** Visible text of every button in the wrapper, for asserting which actions exist. */
export const buttonNames = (wrapper: VueWrapper) => Array.from(
  wrapper.element.querySelectorAll('button, [role="button"]')
).filter((b) => !b.matches('.q-icon, [aria-hidden="true"]')).map((b) => buttonName(b)).filter(Boolean);

/** Let pending promises, timers of length 0 and Vue watchers settle. */
export async function settle(times = 3) {
  for (let i = 0; i < times; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => { setTimeout(resolve, 0); });
    // eslint-disable-next-line no-await-in-loop
    await flushPromises();
  }
}

/** Poll until the callback stops throwing (for UI that updates after a transition). */
export async function waitFor(check: () => void, tries = 40) {
  let last: unknown;
  for (let i = 0; i < tries; i += 1) {
    try {
      check();
      return;
    } catch (e) {
      last = e;
      // eslint-disable-next-line no-await-in-loop
      await settle(1);
    }
  }
  throw last;
}

// ---- Password field -------------------------------------------------------

/** The eye icon that toggles password visibility. The input is found by its data-testid. */
export function togglePasswordVisibility(root: ParentNode, testid = 'password') {
  const input = root.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
  const field = input?.closest('.q-field');
  const icon = field?.querySelector<HTMLElement>('.q-field__append .q-icon');
  if (!icon) throw new Error(`No visibility toggle for ${testid}`);
  icon.click();
}

// ---- Select menus ---------------------------------------------------------
// Menus are virtual lists, which draw no rows in a DOM without layout. Options are therefore
// read from the select's props and chosen through the select's exposed toggleOption, which is
// what a click on that row does.

type SelectVm = {
  $props: { options: unknown[]; optionLabel?: unknown };
  toggleOption: (option: unknown) => void;
};
let activeSelect: SelectVm | null = null;

const labelOf = (option: unknown, labelProp: unknown): string => {
  if (typeof labelProp === 'function') return norm(String(labelProp(option)));
  if (typeof labelProp === 'string' && option && typeof option === 'object') {
    return norm(String((option as Record<string, unknown>)[labelProp]));
  }
  return norm(String(option));
};

/** Open the select that carries this data-testid, and make it the target of openMenuOptions/pickOption. */
export async function openSelect(wrapper: VueWrapper, testid: string) {
  const el = wrapper.element.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
  if (!el) throw new Error(`No select ${testid}`);
  const found = wrapper.findAllComponents({ name: 'QSelect' })
    .find((c) => c.element.contains(el) || c.element === el);
  if (!found) throw new Error(`No QSelect for ${testid}`);
  activeSelect = found.vm as unknown as SelectVm;
  el.click();
  await settle();
}

/** Labels of the options in the select opened last. */
export function openMenuOptions(): string[] {
  if (!activeSelect) throw new Error('No select opened');
  const { options, optionLabel } = activeSelect.$props;
  return options.map((o) => labelOf(o, optionLabel));
}

/** Choose an option by its label in the select opened last. */
export async function pickOption(text: string) {
  if (!activeSelect) throw new Error('No select opened');
  const { options, optionLabel } = activeSelect.$props;
  const option = options.find((o) => labelOf(o, optionLabel) === text);
  if (option === undefined) throw new Error(`No option "${text}"`);
  activeSelect.toggleOption(option);
  await settle();
}

// ---- Dialogs --------------------------------------------------------------

/** Text of the open dialog, or '' when none is open. */
export function dialogText(): string {
  const dialog = document.querySelector('[role="dialog"], .q-dialog');
  return norm(dialog?.textContent);
}

/** Click OK or Cancel on the open dialog and let it close. */
export async function answerDialog(label: 'OK' | 'Cancel' | 'Ok') {
  const dialog = document.querySelector<HTMLElement>('[role="dialog"], .q-dialog');
  if (!dialog) throw new Error('No dialog open');
  const target = button(dialog, new RegExp(`^${label}$`, 'i'));
  if (!target) throw new Error(`No ${label} button in dialog`);
  target.click();
  await settle(5);
}

// ---- Lists: swipe and infinite scroll ---------------------------------------

/**
 * Fire the left (clear) or right (delete) swipe action of one transaction row.
 * Swipe gestures are not reproducible in happy-dom, so this emits the same event the
 * row emits after a completed swipe.
 */
export async function completeSwipe(wrapper: VueWrapper, rowTestId: string, direction: 'left' | 'right') {
  const row = wrapper.findAllComponents({ name: 'QSlideItem' })
    .find((item) => item.element.closest(`[data-testid="${rowTestId}"]`) !== null
      || item.element.matches(`[data-testid="${rowTestId}"]`));
  if (!row) throw new Error(`No swipe row ${rowTestId}`);
  row.vm.$emit(direction, { reset: () => {} });
  await settle();
}

/** Ask the infinite scroller for the next page; returns the `done` callback spy. */
export async function loadMore(wrapper: VueWrapper, index = 1) {
  const scroller = wrapper.findComponent({ name: 'QInfiniteScroll' });
  if (!scroller.exists()) throw new Error('No infinite scroller rendered');
  const done = vi.fn();
  scroller.vm.$emit('load', index, done);
  await settle(5);
  return done;
}

// ---- Keyboard and toolbar ---------------------------------------------------

/** Send a key as the app sees it (the keyevents store feeds the view's shortcuts). */
export async function pressKey(key: string, mods: { shift?: boolean; ctrl?: boolean } = {}) {
  useKeyeventsStore().addKeyEvent(new KeyboardEvent('keydown', {
    key,
    shiftKey: !!mods.shift,
    ctrlKey: !!mods.ctrl
  }));
  await settle(3);
}

/** Run a toolbar action registered by the view (the layout that draws the toolbar is not mounted). */
export async function runToolbarAction(name: string) {
  const action = useToolbarStore().actions.find((a) => a.name === name);
  if (!action) throw new Error(`No toolbar action ${name}`);
  await action.clickHandler();
  await settle();
}

export const toolbarActionNames = () => useToolbarStore().actions.map((a) => a.name);

// ---- Fixtures ---------------------------------------------------------------

/** A JWT-shaped token the auth store can decode. */
export function fakeAccessToken(): string {
  const b64 = (o: object) => btoa(JSON.stringify(o));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${b64({ alg: 'none' })}.${b64({ sub: 'user-1', exp })}.sig`;
}

export const oauthReply = () => ({
  accessToken: fakeAccessToken(),
  refreshToken: 'refresh-1',
  expiresIn: 3600
});

export function makeAccount(overrides: Record<string, unknown> = {}) {
  return {
    id: 'acc-1',
    name: 'Checking',
    accountTypeId: 1,
    accountType: { id: 1, name: 'Checking' },
    startingBalance: 100,
    balance: {
      id: 'bal-1', accountId: 'acc-1', amount: 250, futureAmount: 250
    },
    ...overrides
  };
}

export function makeTransaction(overrides: Record<string, unknown> = {}) {
  return {
    id: 't-1',
    accountId: 'acc-1',
    name: 'Groceries',
    amount: -42.5,
    type: 'withdrawal',
    transactionDate: '2025-01-15 12:00:00',
    cleared: false,
    notes: { note: 'Weekly shop' },
    ...overrides
  };
}

// ---- Requests seen by the mock server --------------------------------------

import { requests as seen } from './server';

/** Requests the view sent, optionally filtered by method and path suffix. */
export function sent(method?: string, pathSuffix = '') {
  return seen.filter((r) => (!method || r.method === method.toUpperCase())
    && r.url.pathname.endsWith(pathSuffix));
}

/** Requests that asked the API for a path, regardless of the method. */
export const sentTo = (pathSuffix: string) => seen.filter((r) => r.url.pathname.endsWith(pathSuffix));

// ---- Messages gap in the harness ---------------------------------------------
// mount.ts provides the default export of src/utils/messages, which is the Vue install
// function, not the messages object the views inject. Until the harness is fixed, a view
// test calls this from its vi.mock factory. It runs the real install against a stub app and
// returns the real messages object (same functions, same Notify output).
export function realMessages(actual: { default: (app: unknown) => void }) {
  const captured: { messages?: unknown } = {};
  actual.default({
    config: { globalProperties: {} },
    provide: (_key: string, value: unknown) => { captured.messages = value; }
  });
  return { default: captured.messages };
}

/** Wait until the text appears somewhere on the page (notifications render a tick late). */
export async function expectMessage(text: string) {
  await waitFor(() => {
    if (!bodyText().includes(text)) {
      throw new Error(`Expected page to show "${text}", got: "${bodyText().slice(0, 300)}"`);
    }
  });
}

/** Type into a text field found by its data-testid (works for q-input and the app's input wrappers). */
export async function typeInto(root: { element: Element }, testid: string, value: string) {
  const host = root.element.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
  const input = host?.matches('input, textarea')
    ? (host as HTMLInputElement)
    : host?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
  if (!input) throw new Error(`No field ${testid}`);
  input.value = value;
  input.dispatchEvent(new Event('input'));
  await settle();
}

/** Visible error text reported by the page, if any (Notify mirror or inline). */
export const alertTexts = () => Array.from(document.querySelectorAll('[role="alert"]'))
  .map((el) => norm(el.textContent));

/**
 * Put the page at a phone or desktop size before mounting. Quasar's screen state only catches up
 * with a resize after a short delay, and a view's `$q.screen` checks read that state.
 */
export async function resizeTo(size: 'phone' | 'desktop') {
  const [width, height] = size === 'phone' ? [390, 800] : [1440, 900];
  (window as unknown as { happyDOM: { setViewport: (v: object) => void } })
    .happyDOM.setViewport({ width, height });
  window.dispatchEvent(new Event('resize'));
  await new Promise((resolve) => { setTimeout(resolve, 150); });
}

/** True when the element and its ancestors are not hidden by display or visibility styles. */
export function isShown(el: Element | null): boolean {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const style = (node as HTMLElement).style;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
  }
  return !!el;
}

/** A text field by its visible label (the label is also the input's aria-label). */
export function fieldByLabel(root: ParentNode, label: string): HTMLInputElement | HTMLTextAreaElement | null {
  return root.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    `input[aria-label="${label}"], textarea[aria-label="${label}"]`
  );
}

/**
 * Whether the transactions filter panel is open. Quasar's slide transition keeps the panel in the
 * DOM when closed, so the open state is read from the panel component.
 */
export function filterOpen(root: VueWrapper): boolean {
  return !!root.findComponent({ name: 'TransactionsFilter' }).props('show');
}

/**
 * Record the navigations a view asks for. The harness routes have no names, and the transactions
 * view reloads (and goes back) when it moves between unnamed routes, so assertions on a
 * destination outside the account read the request instead of the final location.
 */
export function recordPushes(router: { push: (to: string) => unknown }) {
  return vi.spyOn(router, 'push');
}
