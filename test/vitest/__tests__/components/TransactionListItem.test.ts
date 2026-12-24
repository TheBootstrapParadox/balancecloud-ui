import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect, beforeEach } from 'vitest';
import TransactionListItem from 'src/components/TransactionListItem.vue';
import { useSettingsStore } from 'src/stores/settingsStore';

useApp();

const transaction = (overrides: Record<string, unknown> = {}) => ({
  id: 't-1',
  accountId: 'acc-1',
  type: 'withdrawal',
  transactionDate: '2020-03-05 12:00:00',
  name: 'Groceries',
  amount: 42.5,
  notes: { id: 'n-1', transactionId: 't-1', note: 'Weekly shop' },
  cleared: false,
  ...overrides
});
const settings = () => {
  useSettingsStore().settings.currency = '$';
};
const checkbox = () => document.querySelector('[role="checkbox"]') as HTMLElement;

describe('TransactionListItem', () => {
  beforeEach(() => ui.enableTouch());

  it('shows the name, note, amount and date', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: false, clearSet: false }, setup: settings });
    expect(wrapper.text()).toContain('Groceries');
    expect(wrapper.text()).toContain('Weekly shop');
    expect(wrapper.text()).toContain('$42.50');
    expect(wrapper.text()).toMatch(/3\/5\/2020/);
  });

  it('shortens a long note to 60 characters', async () => {
    const note = 'x'.repeat(70);
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction({ notes: { id: 'n', transactionId: 't-1', note } }), clearMode: false, clearSet: false }, setup: settings });
    expect(wrapper.text()).toContain(`${'x'.repeat(60)}...`);
    expect(wrapper.text()).not.toContain('x'.repeat(61));
  });

  it('shows a note of 60 characters or fewer in full', async () => {
    const note = 'y'.repeat(60);
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction({ notes: { id: 'n', transactionId: 't-1', note } }), clearMode: false, clearSet: false }, setup: settings });
    expect(wrapper.text()).toContain(note);
    expect(wrapper.text()).not.toContain(`${note}...`);
  });

  it('reports the tap with the transaction id', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: false, clearSet: false }, setup: settings });
    await ui.clickEl(ui.findByText('Groceries', wrapper.element) as HTMLElement);
    expect(wrapper.emitted('transaction-clicked')).toEqual([['t-1']]);
  });

  it('hides the selection box outside clear mode', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: false, clearSet: false }, setup: settings });
    expect(wrapper.find('[role="checkbox"]').isVisible()).toBe(false);
  });

  it('in clear mode, tapping the row ticks the box instead of opening the transaction', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: true, clearSet: false }, setup: settings });
    await ui.clickEl(ui.findByText('Groceries', wrapper.element) as HTMLElement);
    expect(wrapper.emitted('transaction-clicked')).toBeUndefined();
    expect(wrapper.emitted('transaction-set')).toEqual([['t-1', true]]);
  });

  it('in clear mode, shows the box ticked when it is already selected', async () => {
    await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: true, clearSet: true }, setup: settings });
    expect(checkbox().getAttribute('aria-checked')).toBe('true');
  });

  it('unticks the box when clear mode ends', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: true, clearSet: true }, setup: settings });
    await wrapper.setProps({ clearMode: false });
    expect(checkbox().getAttribute('aria-checked')).toBe('false');
  });

  it('swipe right clears the transaction', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: false, clearSet: false }, setup: settings });
    await ui.dragHorizontally(ui.findByText('Groceries', wrapper.element) as HTMLElement, 'right');
    expect(wrapper.emitted('transaction-cleared')).toEqual([['t-1']]);
  });

  it('swipe left deletes the transaction', async () => {
    const { wrapper } = await mountWithApp(TransactionListItem, { props: { transaction: transaction(), clearMode: false, clearSet: false }, setup: settings });
    await ui.dragHorizontally(ui.findByText('Groceries', wrapper.element) as HTMLElement, 'left');
    expect(wrapper.emitted('transaction-deleted')).toEqual([['t-1']]);
  });
});
