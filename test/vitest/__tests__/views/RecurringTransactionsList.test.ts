import { useApp, mountWithApp, reply, networkError, server, BASE } from '../../helpers/mount';
import { button, clickText, iconButton, settle } from '../../helpers/ui-views';
import { describe, it, expect } from 'vitest';
import { http } from 'msw';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import RecurringTransactionsList from 'src/views/RecurringTransactionsList.vue';

useApp();

const accounts = [
  { id: 'a1', name: 'Checking', accountType: { name: 'Checking' } }
];

const rent = {
  id: 'r1',
  name: 'Rent',
  accountId: 'a1',
  amount: 1200,
  type: 'withdrawal',
  cleared: false,
  frequency: 1,
  iterator: 'monthly',
  createPriorToIterator: 0,
  start: '2026-01-01T00:00:00',
  end: null,
  lastRun: null,
  transactionName: { id: 'tn1', name: 'Rent payment' }
};

const seed = () => {
  useAccountsStore().accounts = accounts as never;
  useSettingsStore().settings.currency = '$';
};

describe('RecurringTransactionsList', () => {
  it('lists each recurring transaction with its schedule, account and amount', async () => {
    reply('get', 'recurring-transactions', [rent]);
    const { wrapper } = await mountWithApp(RecurringTransactionsList, {
      route: '/app/recurring-transactions', page: true, setup: seed
    });
    await settle();

    expect(wrapper.text()).toContain('Rent');
    expect(wrapper.text()).toContain('Rent payment');
    expect(wrapper.text()).toContain('Every month on the 1st');
    expect(wrapper.text()).toContain('Checking - $1,200.00');
    expect(wrapper.text()).toContain('Jan 1, 2026');
  });

  it('says so when there are no recurring transactions', async () => {
    reply('get', 'recurring-transactions', []);
    const { wrapper } = await mountWithApp(RecurringTransactionsList, {
      route: '/app/recurring-transactions', page: true, setup: seed
    });
    await settle();

    expect(wrapper.text()).toContain('No recurring transactions');
    // Ticket: BAL-6 - the empty state gives a next step.
    expect(wrapper.element.querySelector('[data-testid="create-first-recurring"]')?.textContent).toContain('Add a recurring transaction');
  });

  it('shows placeholders, not the empty message, while loading', async () => {
    server.use(http.get(`${BASE}/recurring-transactions`, () => new Promise(() => {})));
    const { wrapper } = await mountWithApp(RecurringTransactionsList, {
      route: '/app/recurring-transactions', page: true, setup: seed
    });
    await settle();

    expect(wrapper.text()).not.toContain('No recurring transactions');
    expect(wrapper.text()).not.toContain('Rent');
  });

  // Ticket: BAL-19
  it('does not claim there are no recurring transactions when the list fails to load', async () => {
    // KNOWN DEFECT: onMounted catches the fetch error and only logs it, so
    // isReady becomes true with an empty list and the page reads as "none".
    networkError('get', 'recurring-transactions');
    const { wrapper } = await mountWithApp(RecurringTransactionsList, {
      route: '/app/recurring-transactions', page: true, setup: seed
    });
    await settle();

    expect(wrapper.text()).not.toContain('No recurring transactions');
    expect(wrapper.text()).toMatch(/could not|error|try again/i);
  });

  it('opens the editor for a recurring transaction when it is tapped', async () => {
    reply('get', 'recurring-transactions', [rent]);
    const { router, wrapper } = await mountWithApp(RecurringTransactionsList, {
      route: '/app/recurring-transactions', page: true, setup: seed
    });
    await settle();

    await clickText('Rent', wrapper.element as HTMLElement);

    expect(router.currentRoute.value.path).toBe('/app/recurring-transactions/transactions/r1');
  });

  it('opens a blank editor from the add button', async () => {
    reply('get', 'recurring-transactions', []);
    const { router } = await mountWithApp(RecurringTransactionsList, {
      route: '/app/recurring-transactions', page: true, setup: seed
    });
    await settle();

    iconButton('add').click();
    await settle();

    expect(router.currentRoute.value.path).toBe('/app/recurring-transactions/transactions/');
  });
});
