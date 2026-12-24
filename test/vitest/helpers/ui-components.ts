// Interactions that depend on how the UI library renders a control. Component
// tests call these instead of poking library markup themselves, so a library
// swap only has to change this file. Everything else queries by text, role,
// label or data-testid.
import { Platform } from 'quasar';
import { flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';

const ROOT = () => document.body;

/** Visible text of an element, whitespace collapsed. */
export function textOf(el: Element | null | undefined) {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Find an element by its accessible name: aria-label, or the text of an associated label. */
export function findByLabel(label: string, root: ParentNode = ROOT()): HTMLElement | null {
  const direct = [...root.querySelectorAll<HTMLElement>('[aria-label]')]
    .find((el) => el.getAttribute('aria-label') === label);
  if (direct) return direct;
  // Fields with no label element, such as the password box, are named by their placeholder.
  const placeholder = [...root.querySelectorAll<HTMLElement>('[placeholder]')]
    .find((el) => el.getAttribute('placeholder') === label);
  if (placeholder) return placeholder;
  for (const labelEl of root.querySelectorAll('label')) {
    // Quasar prepends the currency symbol to the label text, so match the placeholder as a suffix.
    const labelText = textOf(labelEl);
    if (labelText !== label && !labelText.endsWith(label)) continue;
    const forId = labelEl.getAttribute('for');
    const target = forId
      ? root.querySelector<HTMLElement>(`[id="${forId}"]`)
      : labelEl.querySelector<HTMLElement>('input, textarea, select');
    if (target) return target;
  }
  return null;
}

export function getByLabel(label: string, root?: ParentNode): HTMLElement {
  const el = findByLabel(label, root);
  if (!el) throw new Error(`No field labelled "${label}"`);
  return el;
}

/** The words a button shows, without its icon ligature. */
function buttonText(el: HTMLElement) {
  return textOf(el.querySelector('.block') ?? el);
}

/** Find a button (or button-like control) by its visible text. */
export function findButton(text: string, root: ParentNode = ROOT()): HTMLElement | null {
  return [...root.querySelectorAll<HTMLElement>('button, [role="button"]')]
    .find((el) => buttonText(el) === text) ?? null;
}

export function getButton(text: string, root?: ParentNode): HTMLElement {
  const el = findButton(text, root);
  if (!el) throw new Error(`No button "${text}"`);
  return el;
}

/** Find an element by visible text. Matches the smallest element whose text is exactly `text`. */
export function findByText(text: string, root: ParentNode = ROOT()): HTMLElement | null {
  const candidates = [...root.querySelectorAll<HTMLElement>('*')]
    .filter((el) => textOf(el) === text && ![...el.children].some((c) => textOf(c) === text));
  return candidates[0] ?? null;
}

/** Type into a text field the way a user would: set the value, then fire input. */
export async function typeInto(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  el.focus();
  el.value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  await flushPromises();
}

export async function clickEl(el: Element) {
  (el as HTMLElement).click();
  await flushPromises();
}

/** Open a select through its combobox, as a click does. */
export async function openSelect(combobox: HTMLElement) {
  combobox.click();
  await flushPromises();
  await new Promise((resolve) => { setTimeout(resolve, 0); });
  await flushPromises();
}

/** Options currently shown in the open select menu. */
export function openOptions(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('.q-menu [role="option"]')];
}

export async function chooseOption(text: string) {
  const option = openOptions().find((el) => textOf(el) === text);
  if (!option) {
    throw new Error(`No open option "${text}". Open: ${openOptions().map(textOf).join(', ')}`);
  }
  option.click();
  await flushPromises();
}

/** Open a select that accepts typed filters, type into it and wait for the filter to settle. */
export async function filterSelect(combobox: HTMLInputElement, text: string) {
  await openSelect(combobox);
  await typeInto(combobox, text);
  // Quasar debounces typed filters (input-debounce, 500ms by default).
  await new Promise((resolve) => { setTimeout(resolve, 600); });
  await settle();
}

/** Switch on the switch that sits in the same list row as `text`. */
export function switchFor(text: string): HTMLElement {
  const label = findByText(text);
  const row = label?.closest<HTMLElement>('.q-item') ?? label?.parentElement;
  const sw = row?.querySelector<HTMLElement>('[role="switch"]');
  if (!sw) throw new Error(`No switch next to "${text}"`);
  return sw;
}

export async function clickSwitch(sw: HTMLElement) {
  sw.click();
  await flushPromises();
}

export function isSwitchOn(sw: HTMLElement) {
  return sw.getAttribute('aria-checked') === 'true';
}

/** Move a slider from its keyboard focus. Each press moves one step. */
export async function pressSliderKey(slider: HTMLElement, key: 'ArrowRight' | 'ArrowLeft', times = 1) {
  const keyCode = key === 'ArrowRight' ? 39 : 37;
  for (let i = 0; i < times; i += 1) {
    const evt = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    Object.defineProperty(evt, 'keyCode', { value: keyCode });
    // Quasar listens for keys on the focusable track, which bubbles to the slider root.
    (slider.querySelector('[tabindex="0"]') ?? slider).dispatchEvent(evt);
    await flushPromises();
  }
}

/**
 * Let v-touch-swipe listen. Quasar only binds touch listeners when the
 * platform reports touch, and happy-dom does not, so report it before mounting.
 */
export function enableTouch() {
  (Platform.has as { touch: boolean }).touch = true;
}

/** Swipe on an element: touch down, move, lift. Distances are in pixels. */
export async function swipe(el: HTMLElement, direction: 'left' | 'right' | 'up' | 'down', distance = 150) {
  const dx = direction === 'left' ? -distance : direction === 'right' ? distance : 0;
  const dy = direction === 'up' ? -distance : direction === 'down' ? distance : 0;
  const touch = (x: number, y: number) => [{ clientX: x, clientY: y, pageX: x, pageY: y }];
  const fire = (type: string, x: number, y: number) => {
    const evt = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(evt, 'touches', { value: touch(x, y) });
    Object.defineProperty(evt, 'changedTouches', { value: touch(x, y) });
    el.dispatchEvent(evt);
  };
  fire('touchstart', 200, 200);
  // The directive ignores moves in the same millisecond as the start.
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  fire('touchmove', 200 + dx / 2, 200 + dy / 2);
  fire('touchmove', 200 + dx, 200 + dy);
  fire('touchend', 200 + dx, 200 + dy);
  await flushPromises();
}


/** Whether a button of a button group is the highlighted (chosen) one. */
export function isChosenButton(text: string): boolean {
  const button = findButton(text);
  if (!button) throw new Error(`No button "${text}"`);
  return button.classList.contains('bg-primary');
}

/** The badge dot rendered inside a navigation item, if any. */
export function badgeIn(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>('.q-badge');
}

/** Elements with a given role inside a root, the way assistive technology sees them. */
export function getAllByRole(role: string, root: ParentNode = ROOT()): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`[role="${role}"]`)];
}

/** The element carrying a data-testid, if it is rendered. */
export function findByTestId(id: string, root: ParentNode = ROOT()): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

/** Let pending timers and renders run, as a user pause would. */
export async function settle() {
  await flushPromises();
  await new Promise((resolve) => { setTimeout(resolve, 0); });
  await flushPromises();
  await nextTick();
}

/** Quasar reads the screen size on a debounced resize. Let it catch up after the viewport changes. */
export async function settleViewport() {
  window.dispatchEvent(new Event('resize'));
  await settle();
  await new Promise((resolve) => { setTimeout(resolve, 50); });
  await settle();
}

/**
 * Drag horizontally with the mouse, the way a swipe-to-act row is driven
 * on a desktop. Quasar's slide item listens for mouse drags on the document.
 */
export async function dragHorizontally(el: HTMLElement, direction: 'left' | 'right', distance = 150) {
  const dx = direction === 'left' ? -distance : distance;
  const mouse = (type: string, x: number, target: EventTarget) => {
    target.dispatchEvent(new MouseEvent(type, {
      bubbles: true, cancelable: true, clientX: x, clientY: 200, button: 0
    }));
  };
  mouse('mousedown', 200, el);
  await new Promise((resolve) => { setTimeout(resolve, 5); });
  mouse('mousemove', 200 + dx / 2, document);
  mouse('mousemove', 200 + dx, document);
  mouse('mouseup', 200 + dx, document);
  // The slide item acts after a short timer once the drag has completed.
  await new Promise((resolve) => { setTimeout(resolve, 300); });
  await settle();
}
