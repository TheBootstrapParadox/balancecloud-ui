import { useApp, mountWithApp, reply, networkError, requests, server, BASE } from '../../helpers/mount';
import {
  button, field, fieldValue, typeAndCommit, typeAmount, chooseOption, isOn, setToggle,
  answerDialog, dialogText, expectNoDialog, notifications, settle, useNotifications
} from '../../helpers/ui-views';
import { describe, it, expect, vi } from 'vitest';
import { http } from 'msw';
import { DateTime } from 'luxon';
import { db } from 'src/services/localDb';
import Storage from 'src/utils/storage';
import { useAuthStore } from 'src/stores/authStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSyncStore } from 'src/stores/syncStore';
import SingleTransaction from 'src/views/SingleTransaction.vue';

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

// Cached rows of u1 on this device, as a sign-in leaves them: the owner and a stored session.
const seedSignedInCache = async () => {
  const token = `h.${btoa('{"sub":"u1"}')}.s`;
  Storage.set('accessToken', token);
  Storage.setJSON('sessionUser', { id: 'u1', accessToken: token });
  await db.keyValue.put({ key: 'cacheOwner', value: 'u1' });
};
// The session of u1 in memory, as the app holds it once signed in.
const signedIn = () => {
  useAuthStore().accessToken = Storage.get<string>('accessToken');
  useAuthStore().sessionUserId = 'u1';
};
useNotifications();

const accounts = [
  { id: 'a1', name: 'Checking', accountType: { name: 'Checking', depositName: 'Deposit', withdrawalName: 'Withdrawal' }, balance: { id: 'b1', accountId: 'a1', amount: 100, futureAmount: 100 } },
  { id: 'a2', name: 'Savings', accountType: { name: 'Savings' }, balance: { id: 'b2', accountId: 'a2', amount: 50, futureAmount: 50 } }
];

const existing = {
  id: 't1',
  accountId: 'a1',
  name: 'Groceries',
  type: 'withdrawal',
  transactionDate: '2026-03-10 12:00:00',
  amount: 45.5,
  cleared: true,
  notes: { id: 'n1', transactionId: 't1', note: 'Weekly shop' }
};

function seedAccounts() {
  reply('get', 'accounts', accounts);
  reply('get', 'transaction-names', []);
  return () => { useAccountsStore().accounts = accounts as never; };
}

const savedBody = (method: string, path: string) => requests.find(
  (r) => r.method === method && r.url.pathname === `${new URL(BASE).pathname}/${path}`
)?.body as Record<string, unknown> | undefined;

describe('SingleTransaction', () => {
  it('opens a blank withdrawal form for the account when adding', async () => {
    const seed = seedAccounts();
    const { wrapper } = await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions', page: true, setup: seed
    });
    await settle();

    expect(wrapper.text()).toContain('Add');
    expect(button('Add')).toBeTruthy();
    expect(fieldValue('Amount')).toMatch(/^0(\.0+)?$/);
    expect(isOn('Deposit?')).toBe(false);
    expect(wrapper.text()).not.toContain('Delete Transaction');
  });

  it('loads an existing transaction into the form for editing', async () => {
    reply('get', 'transactions/t1', existing);
    const seed = seedAccounts();
    const { wrapper } = await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    expect(fieldValue('Transaction name')).toBe('Groceries');
    expect(fieldValue('Amount')).toContain('45');
    expect(fieldValue('Notes')).toBe('Weekly shop');
    expect(isOn('Cleared?')).toBe(true);
    expect(button('Save')).toBeTruthy();
    expect(wrapper.text()).toContain('Delete Transaction');
  });

  it('shows placeholders while the transaction is loading', async () => {
    server.use(http.get(`${BASE}/transactions/t1`, () => new Promise(() => {})));
    const seed = seedAccounts();
    mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    expect(() => field('Transaction name')).toThrow();
    expect(() => button('Save')).toThrow();
  });

  it('tells the user when an existing transaction cannot be loaded and shows no form', async () => {
    networkError('get', 'transactions/t1');
    const seed = seedAccounts();
    const { wrapper } = await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    expect(notifications().length).toBeGreaterThan(0);
    expect(wrapper.text()).not.toContain('Delete Transaction');
    expect(() => field('Transaction name')).toThrow();
  });

  // Ticket: BAL-18
  it('the error notice for a failed load names the problem', async () => {
    // KNOWN DEFECT: the notice reads "...during the request: undefined" because
    // $messages.apiError expects an AxiosResponse but is given an AxiosError.
    reply('get', 'transactions/t1', { message: 'Not found' }, 404);
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    expect(notifications().join(' ')).not.toMatch(/undefined/);
  });

  it('uses the saved copy when offline and does not call the server', async () => {
    await db.transactions.put({ ...existing, accountId: 'a1' } as never);
    const seed = seedAccounts();
    const { wrapper } = await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true,
      setup: async () => {
        useSyncStore().isOnline = false;
        seed();
      }
    });
    await settle();

    expect(fieldValue('Transaction name')).toBe('Groceries');
    expect(wrapper.text()).toContain('Delete Transaction');
    expect(requests.filter((r) => r.method === 'GET' && r.url.pathname.endsWith('/transactions/t1'))).toHaveLength(0);
  });

  it('saves a new withdrawal and sends it to the server', async () => {
    await seedSignedInCache();
    reply('post', 'transactions', { id: 'new-1', accountId: 'a1', name: 'Coffee', type: 'withdrawal', amount: 4.5, transactionDate: '2026-03-10T12:00:00', cleared: false });
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions', page: true, setup: () => { signedIn(); seed(); }
    });
    await settle();

    await typeAndCommit('Transaction name', 'Coffee');
    await typeAmount('Amount', 4.5);
    button('Add').click();
    await settle();

    const body = savedBody('POST', 'transactions');
    expect(body).toMatchObject({ name: 'Coffee', accountId: 'a1', type: 'withdrawal', amount: 4.5, cleared: false });
    expect(await db.transactions.count()).toBe(1);
  });

  it('saves a deposit when the deposit switch is on', async () => {
    reply('post', 'transactions', { id: 'new-2', accountId: 'a1', name: 'Salary', type: 'deposit', amount: 1000, transactionDate: '2026-03-10T12:00:00', cleared: false });
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions', page: true, setup: seed
    });
    await settle();

    await typeAndCommit('Transaction name', 'Salary');
    await typeAmount('Amount', 1000);
    await setToggle('Deposit?', true);
    button('Add').click();
    await settle();

    expect(savedBody('POST', 'transactions')).toMatchObject({ type: 'deposit', amount: 1000 });
  });

  it('saves the account chosen from the account picker', async () => {
    reply('post', 'transactions', { id: 'new-3', accountId: 'a2', name: 'Transfer', type: 'withdrawal', amount: 20, transactionDate: '2026-03-10T12:00:00', cleared: false });
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions', page: true, setup: seed
    });
    await settle();

    await typeAndCommit('Transaction name', 'Transfer');
    await typeAmount('Amount', 20);
    await chooseOption('Account', 'Savings');
    button('Add').click();
    await settle();

    expect(savedBody('POST', 'transactions')).toMatchObject({ accountId: 'a2' });
  });

  it('updates an existing transaction with the edited values', async () => {
    const withoutNote = { ...existing, notes: null };
    reply('get', 'transactions/t1', withoutNote);
    reply('put', 'transactions/t1', { ...withoutNote, amount: 60 });
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    await typeAmount('Amount', 60);
    button('Save').click();
    await settle();

    expect(savedBody('PUT', 'transactions/t1')).toMatchObject({ id: 't1', name: 'Groceries', amount: 60 });
  });

  // Ticket: BAL-16
  it('saves an edited transaction that already has a note', async () => {
    // KNOWN DEFECT: state.transaction.notes is a Vue reactive proxy, and the
    // save spreads it into the object written to IndexedDB, which cannot clone
    // proxies (DataCloneError). The user sees the generic request error and the
    // edit is not saved. Any transaction with a non-empty note hits this.
    reply('get', 'transactions/t1', existing);
    reply('put', 'transactions/t1', { ...existing, amount: 60 });
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    await typeAmount('Amount', 60);
    button('Save').click();
    await settle();

    expect(notifications()).toEqual([]);
    expect(savedBody('PUT', 'transactions/t1')).toMatchObject({ amount: 60 });
  });

  it('shows the server message and saves nothing when the server rejects the transaction', async () => {
    reply('post', 'transactions', { message: 'The amount field is required.' }, 422);
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions', page: true, setup: seed
    });
    await settle();

    await typeAndCommit('Transaction name', 'Rent');
    button('Add').click();
    await settle();

    expect(notifications().length).toBeGreaterThan(0);
    expect(await db.transactions.count()).toBe(0);
    expect(useAccountsStore().transactions('a1')?.transactions ?? []).toHaveLength(0);
  });

  it('asks before deleting and deletes when confirmed', async () => {
    reply('get', 'transactions/t1', existing);
    reply('delete', 'transactions/t1', {});
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    button('Delete Transaction').click();
    await settle();
    expect(dialogText()).toContain('Delete the transaction');
    expect(dialogText()).toContain('This cannot be undone.');
    await answerDialog('Delete transaction');
    await settle();

    expect(requests.some((r) => r.method === 'DELETE' && r.url.pathname.endsWith('/transactions/t1'))).toBe(true);
  });

  it('keeps the transaction when the delete is cancelled', async () => {
    reply('get', 'transactions/t1', existing);
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t1', page: true, setup: seed
    });
    await settle();

    button('Delete Transaction').click();
    await settle();
    await answerDialog('Cancel');
    await settle();

    expectNoDialog();
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
    expect(fieldValue('Transaction name')).toBe('Groceries');
  });

  it('goes back when cancel is pressed', async () => {
    const seed = seedAccounts();
    const { router } = await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions', page: true, setup: seed
    });
    await settle();
    const back = vi.spyOn(router, 'back');

    button('cancel').click();
    await settle();

    expect(back).toHaveBeenCalled();
  });

  // Ticket: BAL-17
  it('does not let a future-dated transaction stay cleared', async () => {
    // KNOWN DEFECT: the watch in SingleTransaction.vue is on the computed ref
    // itself (`() => isClearDisabled`), so it never fires and a future-dated
    // transaction keeps cleared: true.
    const future = DateTime.utc().plus({ days: 30 }).toFormat('yyyy-MM-dd HH:mm:ss');
    reply('get', 'transactions/t2', { ...existing, id: 't2', transactionDate: future, cleared: true });
    reply('put', 'transactions/t2', {});
    const seed = seedAccounts();
    await mountWithApp(SingleTransaction, {
      route: '/app/accounts/a1/transactions/t2', page: true, setup: seed
    });
    await settle();

    expect(isOn('Cleared?')).toBe(false);
    button('Save').click();
    await settle();
    expect(savedBody('PUT', 'transactions/t2')).toMatchObject({ cleared: false });
  });
});
