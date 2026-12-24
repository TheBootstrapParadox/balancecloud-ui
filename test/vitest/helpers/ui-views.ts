// Library-specific interactions for the view tests. Everything here may know
// the UI library's DOM; the test files only use the functions below, which
// are named after what a user does. When the library is swapped, this is the
// file to change.
import { config, flushPromises } from '@vue/test-utils';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { Notify, QBtn } from 'quasar';

const norm = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();

/** Visible text of an element, leaving out icon ligatures such as "add" or "done". */
export function textOf(el: Element): string {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('.q-icon, i, .material-icons').forEach((icon) => icon.remove());
  return norm(copy.textContent);
}

/** Find a visible element by its exact accessible text (button, link or option). */
function byText(root: ParentNode, selector: string, text: string): HTMLElement | null {
  const found = Array.from(root.querySelectorAll<HTMLElement>(selector))
    .find((el) => textOf(el) === text || el.getAttribute('aria-label') === text);
  return found ?? null;
}

/** A button with this visible text or aria-label, anywhere in the page (dialogs and menus included). */
export function button(name: string, root: ParentNode = document.body): HTMLElement {
  const el = byText(root, 'button, [role="button"], a', name);
  if (!el) throw new Error(`No button "${name}"`);
  return el;
}

export function queryButton(name: string, root: ParentNode = document.body): HTMLElement | null {
  return byText(root, 'button, [role="button"], a', name);
}

/**
 * The form control for a labelled field. Matches the field label text, the
 * placeholder, or aria-label. Works for text inputs, number inputs, textareas
 * and select-like inputs.
 */
export function field(label: string, root: ParentNode = document.body): HTMLInputElement | HTMLTextAreaElement {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(
    'label, .q-field__label, [aria-label], [placeholder]'
  ));
  for (const el of candidates) {
    const matches = textOf(el) === label
      || el.getAttribute('aria-label') === label
      || el.getAttribute('placeholder') === label;
    if (!matches) continue;
    const scope = el.closest('.q-field, .q-item, label') ?? el.parentElement;
    const input = el.matches('input, textarea') ? el : scope?.querySelector<HTMLInputElement>(
      'input:not([type="hidden"]), textarea'
    );
    if (input) return input as HTMLInputElement;
  }
  const byPlaceholder = root.querySelector<HTMLInputElement>(`[placeholder="${label}"]`);
  if (byPlaceholder) return byPlaceholder;
  throw new Error(`No field "${label}"`);
}

export function setField(label: string, value: string, root: ParentNode = document.body) {
  const input = field(label, root);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return flushPromises();
}

/** Current text shown in a labelled field. */
export function fieldValue(label: string, root: ParentNode = document.body): string {
  return field(label, root).value;
}

/** The option list is teleported to the body. Choose an option by its visible text. */
export async function chooseOption(label: string, option: string, root: ParentNode = document.body) {
  const input = field(label, root);
  input.click();
  await settle(200);
  const match = Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"], .q-menu .q-item, .q-item'))
    .find((el) => textOf(el) === option);
  if (!match) throw new Error(`No option "${option}" for "${label}"`);
  match.click();
  await flushPromises();
}

/** Toggle or read a switch-like control found by its label text. */
export function toggle(label: string, root: ParentNode = document.body): HTMLElement {
  const rows = Array.from(root.querySelectorAll<HTMLElement>('.q-item, label, div'))
    .filter((el) => norm(el.textContent).startsWith(label) && el.querySelector('[role="switch"], [role="checkbox"]'));
  const row = rows.sort((a, b) => norm(a.textContent).length - norm(b.textContent).length)[0];
  const control = row?.querySelector<HTMLElement>('[role="switch"], [role="checkbox"]');
  if (!control) throw new Error(`No switch "${label}"`);
  return control;
}

export function isOn(label: string, root: ParentNode = document.body): boolean {
  return toggle(label, root).getAttribute('aria-checked') === 'true';
}

export async function setToggle(label: string, on: boolean, root: ParentNode = document.body) {
  if (isOn(label, root) !== on) {
    toggle(label, root).click();
    await flushPromises();
  }
}

/** Open the first dialog on screen and return its element. */
export function dialog(): HTMLElement {
  const el = document.body.querySelector<HTMLElement>('[role="dialog"], .q-dialog');
  if (!el) throw new Error('No dialog open');
  return el;
}

export function dialogText(): string {
  return norm(dialog().textContent);
}

/** Type a value into a labelled picker or text field, then commit it with Enter. */
export async function typeAndCommit(label: string, value: string, root: ParentNode = document.body) {
  const input = field(label, root);
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flushPromises();
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
  await flushPromises();
  input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', keyCode: 13, bubbles: true }));
  await flushPromises();
  input.dispatchEvent(new Event('blur', { bubbles: true }));
  await settle(50);
}

/**
 * Type an amount into a money field one digit at a time, the way a user does.
 * The field shifts digits in from the right, so 4.5 is typed as "450".
 */
export async function typeAmount(label: string, amount: number, root: ParentNode = document.body) {
  const input = field(label, root);
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flushPromises();
  for (const digit of Math.round(amount * 100).toString()) {
    input.value += digit;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
  }
}

/** Type a value into the dialog's prompt input and press a dialog button. */
export async function answerPrompt(value: string, buttonName: 'OK' | 'Cancel') {
  const input = dialog().querySelector<HTMLInputElement>('input');
  if (!input) throw new Error('Dialog has no prompt input');
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  button(buttonName, dialog()).click();
  await flushPromises();
}

export async function answerDialog(buttonName: 'OK' | 'Cancel') {
  button(buttonName, dialog()).click();
  await flushPromises();
}

/** Expect no dialog to be open. */
export function expectNoDialog() {
  expect(document.body.querySelector('[role="dialog"], .q-dialog')).toBeNull();
}

/** Wait for the sliding/animated transitions to finish. */
export async function settle(ms = 300) {
  await new Promise((resolve) => { setTimeout(resolve, ms); });
  await flushPromises();
}

// Notifications are recorded by the wrapped messages object (see logNotices),
// not read from the DOM: the harness empties document.body after each test,
// which detaches Quasar's notification container for later tests in the file.
const noticeLog: string[] = [];

/** Call once in a test file: clears the notification record before each test. */
export function useNotifications() {
  beforeEach(() => { noticeLog.length = 0; });
  afterEach(() => { noticeLog.length = 0; });
}

/**
 * Run a messages call (show, error, apiError...) and record the text Quasar
 * was asked to display. Used by the test file's messages mock.
 */
export function logNotices<T>(call: () => T): T {
  const spy = vi.spyOn(Notify, 'create');
  try {
    return call();
  } finally {
    spy.mock.calls.forEach(([options]) => noticeLog.push(norm((options as { message?: string })?.message)));
    spy.mockRestore();
  }
}

/** Text of every notification raised since the test started. */
export function notifications(): string[] {
  return [...noticeLog];
}

/** Click a visible element by its text (for non-button controls like list rows). */
export async function clickText(text: string, root: ParentNode = document.body) {
  const el = Array.from(root.querySelectorAll<HTMLElement>('*'))
    .filter((node) => textOf(node) === text && node.children.length === 0)[0]
    ?? Array.from(root.querySelectorAll<HTMLElement>('*')).find((node) => textOf(node) === text);
  if (!el) throw new Error(`No element with text "${text}"`);
  el.click();
  await flushPromises();
}

/** A clickable icon (Material ligature name such as "chevron_left"). */
export function iconButton(name: string, root: ParentNode = document.body): HTMLElement {
  const el = Array.from(root.querySelectorAll<HTMLElement>('.q-icon, i, button'))
    .find((node) => node.textContent?.trim() === name);
  if (!el) throw new Error(`No icon "${name}"`);
  return el;
}

/**
 * Run code that causes a promise to reject with nothing catching it (a view
 * whose fetch has no error handler). Returns the rejections seen, and keeps
 * them from failing the whole test run.
 */
export async function captureUnhandledRejections(run: () => Promise<void>): Promise<unknown[]> {
  const seen: unknown[] = [];
  const handler = (reason: unknown) => { seen.push(reason); };
  const previous = process.listeners('unhandledRejection');
  process.removeAllListeners('unhandledRejection');
  process.on('unhandledRejection', handler);
  try {
    await run();
  } finally {
    process.removeListener('unhandledRejection', handler);
    previous.forEach((listener) => process.on('unhandledRejection', listener as never));
  }
  return seen;
}

/** Choose an option from a select whose root carries this data-testid. */
export async function chooseOptionByTestId(testId: string, option: string) {
  const root = document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  if (!root) throw new Error(`No element with data-testid "${testId}"`);
  const input = root.querySelector<HTMLInputElement>('input') ?? root;
  input.click();
  await settle(200);
  const match = Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"], .q-menu .q-item, .q-item'))
    .find((el) => textOf(el) === option);
  if (!match) throw new Error(`No option "${option}" for "${testId}"`);
  match.click();
  await settle(50);
}

/** Poll until the check stops throwing, for work the app does on a timer. */
export async function eventually(check: () => void, timeout = 4000) {
  const started = Date.now();
  for (;;) {
    try {
      check();
      return;
    } catch (error) {
      if (Date.now() - started > timeout) throw error;
      await settle(50);
    }
  }
}

/**
 * Some views render Quasar components by name from a string (`:is="'QBtn'"`),
 * which the harness does not register. Register the ones they need.
 */
export function registerNamedLibraryComponents() {
  config.global.components = { ...config.global.components, QBtn };
}
