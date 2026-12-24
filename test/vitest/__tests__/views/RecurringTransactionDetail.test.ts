import { useApp, mountWithApp, reply, networkError, requests, server, BASE } from '../../helpers/mount';
import {
  button, field, fieldValue, typeAndCommit, typeAmount, setField, chooseOptionByTestId,
  answerDialog, dialogText, expectNoDialog, notifications, settle, useNotifications, setToggle
} from '../../helpers/ui-views';
import { describe, it, expect, vi } from 'vitest';
import { http } from 'msw';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import RecurringTransactionDetail from 'src/views/RecurringTransactionDetail.vue';

// The app's Messages object is the default export of src/utils/messages, but the
// harness passes the module's install() function, so views calling
// $messages.confirm get a function with no methods. Providing the real object here.
vi.mock('src/utils/messages', async (importOriginal) => {
  const mod = await importOriginal<typeof import('src/utils/messages')>();
  let real: Record<string, (...args: unknown[]) => unknown> = {};
  mod.default({
    config: { globalProperties: {} },
    provide: (_key: string, value: unknown) => { real = value as typeof real; }
  } as never);
  const { logNotices } = await import('../../helpers/ui-views');
  const logged = (name: string) => (...args: unknown[]) => logNotices(() => real[name](...args));
  return {
    ...mod,
    default: { ...real, apiError: logged('apiError'), show: logged('show'), error: logged('error'), warn: logged('warn') }
  };
});

useApp();
useNotifications();

const accounts = [
  { id: 'a1', name: 'Checking', accountType: { name: 'Checking', depositName: 'Deposit', withdrawalName: 'Withdrawal' } },
  { id: 'a2', name: 'Savings', accountType: { name: 'Savings' } }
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
  transactionNameId: 'tn1'
};

const seed = () => {
  useAccountsStore().accounts = accounts as never;
  useSettingsStore().settings.currency = '$';
};

const savedBody = (method: string, path: string) => requests.find(
  (r) => r.method === method && r.url.pathname === `${new URL(BASE).pathname}/${path}`
)?.body as Record<string, unknown> | undefined;

describe('RecurringTransactionDetail', () => {
  it('opens a blank form for a new recurring transaction', async () => {
    const { wrapper } = await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/', page: true, setup: seed
    });
    await settle();

    expect(button('Save Recurring Transaction')).toBeTruthy();
    expect(wrapper.text()).not.toContain('Delete Recurring Transaction');
    expect(fieldValue('Transaction name')).toBe('');
    expect(wrapper.text()).toContain('Every month on the');
  });

  it('loads an existing recurring transaction for editing', async () => {
    reply('get', 'recurring-transactions/r1', rent);
    const { wrapper } = await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    expect(fieldValue('Transaction name')).toBe('Rent');
    expect(fieldValue('Amount')).toContain('1,200');
    expect(fieldValue('Every')).toBe('1');
    expect(button('Save')).toBeTruthy();
    expect(wrapper.text()).toContain('Delete Recurring Transaction');
    expect(wrapper.text()).toContain('Every month on the 1st');
  });

  it('pre-fills a new recurring transaction from a single transaction', async () => {
    reply('get', 'transactions/t9', {
      id: 't9', accountId: 'a2', name: 'Netflix', type: 'withdrawal', amount: 15.99, cleared: true,
      transactionDate: '2026-03-10 12:00:00', notes: null
    });
    await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/?transactionId=t9', page: true, setup: seed
    });
    await settle();

    expect(fieldValue('Transaction name')).toBe('Netflix');
    expect(fieldValue('Amount')).toContain('15.99');
  });

  it('shows placeholders while the recurring transaction loads', async () => {
    server.use(http.get(`${BASE}/recurring-transactions/r1`, () => new Promise(() => {})));
    mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    expect(() => field('Transaction name')).toThrow();
    expect(() => button('Save')).toThrow();
  });

  it('tells the user when the recurring transaction cannot be loaded', async () => {
    networkError('get', 'recurring-transactions/r1');
    const { wrapper } = await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    expect(notifications().length).toBeGreaterThan(0);
    expect(() => field('Transaction name')).toThrow();
    expect(wrapper.text()).not.toContain('Delete Recurring Transaction');
  });

  it('creates a new recurring transaction with the chosen schedule', async () => {
    reply('post', 'recurring-transactions', { ...rent, id: 'r2', name: 'Gym', amount: 35, frequency: 2, iterator: 'weekly' });
    const { router } = await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/', page: true, setup: seed
    });
    await settle();
    const back = vi.spyOn(router, 'go');

    await typeAndCommit('Transaction name', 'Gym');
    await typeAmount('Amount', 35);
    await setField('Every', '2');
    await chooseOptionByTestId('frequency-unit', 'week(s)');
    button('Save Recurring Transaction').click();
    await settle();

    expect(savedBody('POST', 'recurring-transactions')).toMatchObject({
      name: 'Gym', accountId: 'a1', amount: 35, frequency: 2, iterator: 'weekly', type: 'withdrawal'
    });
    expect(back).toHaveBeenCalledWith(-1);
  });

  it('saves a deposit when the deposit switch is on', async () => {
    reply('post', 'recurring-transactions', { ...rent, id: 'r3', type: 'deposit' });
    await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/', page: true, setup: seed
    });
    await settle();

    await typeAndCommit('Transaction name', 'Pay');
    await typeAmount('Amount', 500);
    await setToggle('Deposit?', true);
    button('Save Recurring Transaction').click();
    await settle();

    expect(savedBody('POST', 'recurring-transactions')).toMatchObject({ type: 'deposit' });
  });

  it('updates an existing recurring transaction', async () => {
    reply('get', 'recurring-transactions/r1', rent);
    reply('put', 'recurring-transactions/r1', { ...rent, frequency: 2, iterator: 'monthly' });
    await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    await setField('Every', '2');
    button('Save').click();
    await settle();

    expect(savedBody('PUT', 'recurring-transactions/r1')).toMatchObject({ id: 'r1', frequency: 2, iterator: 'monthly' });
  });

  // The minimum of 1 is enforced by the browser's own form validation, whose
  // message is not in the DOM and cannot be read here: check manually.
  it('does not save a frequency below one', async () => {
    reply('get', 'recurring-transactions/r1', rent);
    await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    await setField('Every', '0');
    button('Save').click();
    await settle();

    expect(field('Every').checkValidity()).toBe(false);
    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('keeps the form open and says so when the server rejects the save', async () => {
    reply('get', 'recurring-transactions/r1', rent);
    reply('put', 'recurring-transactions/r1', { message: 'Account is closed.' }, 422);
    const { router } = await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();
    const back = vi.spyOn(router, 'go');

    await setField('Every', '3');
    button('Save').click();
    await settle();

    expect(notifications().length).toBeGreaterThan(0);
    expect(back).not.toHaveBeenCalled();
    expect(fieldValue('Every')).toBe('3');
  });

  it('asks before deleting and deletes when confirmed', async () => {
    reply('get', 'recurring-transactions/r1', rent);
    reply('delete', 'recurring-transactions/r1', {});
    await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    button('Delete Recurring Transaction').click();
    await settle();
    expect(dialogText()).toContain('Delete the recurring transaction');
    expect(dialogText()).toContain('This cannot be undone.');
    await answerDialog('Delete recurring transaction');
    await settle();

    expect(requests.some((r) => r.method === 'DELETE' && r.url.pathname.endsWith('/recurring-transactions/r1'))).toBe(true);
  });

  it('keeps the recurring transaction when the delete is cancelled', async () => {
    reply('get', 'recurring-transactions/r1', rent);
    await mountWithApp(RecurringTransactionDetail, {
      route: '/app/recurring-transactions/transactions/r1', page: true, setup: seed
    });
    await settle();

    button('Delete Recurring Transaction').click();
    await settle();
    await answerDialog('Cancel');
    await settle();

    expectNoDialog();
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
  });
});
