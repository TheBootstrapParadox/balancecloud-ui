import { mountWithApp, useApp, reply, networkError, server, requests } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { http } from 'msw';
import { BASE } from '../../helpers/server';
import AccountTransactions from 'src/views/Account_Transactions.vue';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { db } from 'src/services/localDb';
import Storage from 'src/utils/storage';
import { useAuthStore } from 'src/stores/authStore';
import {
  absorbUnhandledRejections, alertTexts, answerDialog, bodyText, button, clickButton, completeSwipe, dialogText,
  fieldByLabel, filterOpen, findByText, loadMore, makeAccount, makeTransaction, pressKey,
  recordPushes, resizeTo, runToolbarAction, sent, sentTo, settle, toolbarActionNames, typeInto,
  waitFor
} from '../../helpers/ui-accounts';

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

const ACCOUNT_ID = 'acc-1';
const transactionsPath = (id = ACCOUNT_ID) => `accounts/${id}/transactions`;

interface SetupOptions {
  signedIn?: boolean;
  accounts?: ReturnType<typeof makeAccount>[];
  transactions?: ReturnType<typeof makeTransaction>[];
  route?: string;
  viewport?: 'phone' | 'desktop';
  showFuture?: boolean;
  accountsPending?: boolean;
  offlineTransactions?: boolean;
  waitUntilLoaded?: boolean;
}

/** Replies the view asks for, then mounts it and waits until the account and its transactions are in. */
async function mountTransactions(options: SetupOptions = {}) {
  const accounts = options.accounts ?? [makeAccount()];
  if (options.accountsPending) {
    server.use(http.get(`${BASE}/accounts`, () => new Promise(() => {})));
  } else {
    reply('get', 'accounts', accounts);
  }
  for (const account of accounts) {
    // The balance request returns the account with its balance attached.
    reply('get', `accounts/${account.id}`, account);
    if (account.id !== ACCOUNT_ID || !options.offlineTransactions) {
      reply('get', transactionsPath(account.id), account.id === ACCOUNT_ID ? options.transactions ?? [] : []);
    }
  }
  if (options.offlineTransactions) networkError('get', transactionsPath());
  if (options.viewport === 'phone') await resizeTo('phone');

  const mounted = await mountWithApp(AccountTransactions, {
    route: options.route ?? `/app/accounts/${ACCOUNT_ID}`,
    page: true,
    viewport: options.viewport,
    setup: () => {
      if (options.signedIn) signedIn();
      useSettingsStore().settings = { currency: '$', showFuture: options.showFuture ?? true };
    }
  });
  if (!options.accountsPending && options.waitUntilLoaded !== false) {
    await waitFor(() => {
      if (mounted.wrapper.element.querySelector('[data-testid="transactions-loading"]')) {
        throw new Error('still loading');
      }
      if (sentTo(transactionsPath()).length === 0) throw new Error('transactions not requested yet');
    });
    await settle(3);
  }
  return mounted;
}

const row = (root: { element: Element }, id: string) => root.element.querySelector<HTMLElement>(`[data-testid="transaction-${id}"]`);

/** A row's own name text, clicked in clear mode or to open it. */
const tapRow = (root: { element: Element }, id: string, name: string) => {
  findByText(row(root, id) as HTMLElement, name)?.click();
};

/** Type a name into the filter panel and apply it. */
async function filterByName(wrapper: { element: Element }, name: string) {
  const input = fieldByLabel(wrapper.element, 'Filter by Transaction Name');
  input.value = name;
  input.dispatchEvent(new Event('input'));
  await settle();
  await clickButton(wrapper as never, 'Filter');
  // The view applies the filter after a short timer.
  await new Promise((resolve) => { setTimeout(resolve, 120); });
  await waitFor(() => {
    if (!sentTo(transactionsPath()).some((r) => r.url.searchParams.get('name') === name)) {
      throw new Error('filtered request not sent');
    }
  });
  await settle(3);
}

describe('Account transactions', () => {
  describe('loading and content', () => {
    it('shows placeholder rows until the account has loaded', async () => {
      const { wrapper } = await mountTransactions({ accountsPending: true });
      expect(wrapper.element.querySelector('[data-testid="transactions-loading"]')).not.toBeNull();
      expect(row(wrapper, 't-1')).toBeNull();
    });

    it('names the page after the account', async () => {
      await mountTransactions();
      expect(useToolbarStore().title).toBe('Checking');
    });

    it('lists each transaction with its name, note, amount and date', async () => {
      const { wrapper } = await mountTransactions({
        transactions: [
          makeTransaction(),
          makeTransaction({
            id: 't-2', name: 'Paycheck', amount: 1200, type: 'deposit', notes: { note: '' }
          })
        ]
      });
      expect(row(wrapper, 't-1')?.textContent).toContain('Groceries');
      expect(row(wrapper, 't-1')?.textContent).toContain('Weekly shop');
      expect(row(wrapper, 't-1')?.textContent).toContain('42.50');
      expect(row(wrapper, 't-2')?.textContent).toContain('Paycheck');
      expect(row(wrapper, 't-2')?.textContent).toContain('1,200.00');
    });

    it('shows the current balance and, when it differs, the future balance', async () => {
      await mountTransactions({
        accounts: [makeAccount({ balance: { id: 'b', accountId: 'acc-1', amount: 250, futureAmount: 300 } })]
      });
      expect(bodyText()).toContain('Balance');
      expect(bodyText()).toContain('Current:');
      expect(bodyText()).toContain('250.00');
      expect(bodyText()).toContain('Future:');
      expect(bodyText()).toContain('300.00');
    });

    it('hides the future balance when the setting is off', async () => {
      await mountTransactions({
        accounts: [makeAccount({ balance: { id: 'b', accountId: 'acc-1', amount: 250, futureAmount: 300 } })],
        showFuture: false
      });
      expect(bodyText()).toContain('250.00');
      expect(bodyText()).not.toContain('Future:');
    });

    it('shows no transaction rows for an account with no transactions yet', async () => {
      const { wrapper } = await mountTransactions({ transactions: [] });
      expect(wrapper.element.querySelectorAll('[data-testid^="transaction-"]')).toHaveLength(0);
      expect(bodyText()).toContain('Balance');
    });

    it('shows saved transactions when the server cannot be reached', async () => {
      await seedSignedInCache();
      await db.transactions.bulkPut([{ ...makeTransaction({ id: 't-cached', name: 'Cached lunch', notes: null }), accountId: ACCOUNT_ID }]);
      const { wrapper } = await mountTransactions({ offlineTransactions: true, signedIn: true });
      await waitFor(() => {
        if (!row(wrapper, 't-cached')) throw new Error('cached row not shown');
      });
      expect(row(wrapper, 't-cached')?.textContent).toContain('Cached lunch');
    });

    // KNOWN DEFECT: a failed transaction load is swallowed (getTransactions has no catch), so the
    // user sees an empty list with no explanation.
    // Ticket: BAL-19
    it('a failed transaction load tells the user', async () => {
      absorbUnhandledRejections();
      reply('get', 'accounts', [makeAccount()]);
      reply('get', `accounts/${ACCOUNT_ID}`, makeAccount());
      reply('get', transactionsPath(), { message: 'Server error' }, 500);
      await mountWithApp(AccountTransactions, {
        route: `/app/accounts/${ACCOUNT_ID}`,
        page: true,
        setup: () => { useSettingsStore().settings = { currency: '$', showFuture: true }; }
      });
      await waitFor(() => {
        if (alertTexts().length === 0) throw new Error('no message shown');
      });
    });
  });

  describe('starting balance', () => {
    it('asks for the starting balance when the account has none', async () => {
      const { wrapper } = await mountTransactions({
        accounts: [makeAccount({ startingBalance: null })]
      });
      expect(bodyText()).toContain('Enter your starting Balance');
      expect(button(wrapper.element, 'Save')).not.toBeNull();
    });

    it('sends the account update when Save is pressed', async () => {
      reply('put', `accounts/${ACCOUNT_ID}`, makeAccount({ startingBalance: 10 }));
      const { wrapper } = await mountTransactions({
        accounts: [makeAccount({ startingBalance: null })]
      });
      await typeInto(wrapper, 'starting-balance', '1000');
      await clickButton(wrapper, 'Save');
      await settle(5);
      expect(sent('put', `/accounts/${ACCOUNT_ID}`).length).toBeGreaterThan(0);
      expect(sent('put', `/accounts/${ACCOUNT_ID}`)[0].body).toMatchObject({ id: ACCOUNT_ID });
    });

    // KNOWN DEFECT: the starting-balance input's ref shadows the component's ref of the same name,
    // so Number(newStartingBalance.value) is NaN, which is sent as null. The typed amount never saves.
    // Ticket: BAL-15
    it('saving a starting balance sends the amount typed', async () => {
      reply('put', `accounts/${ACCOUNT_ID}`, makeAccount({ startingBalance: 10 }));
      const { wrapper } = await mountTransactions({
        accounts: [makeAccount({ startingBalance: null })]
      });
      await typeInto(wrapper, 'starting-balance', '1000');
      await clickButton(wrapper, 'Save');
      await settle(5);
      const [save] = sent('put', `/accounts/${ACCOUNT_ID}`);
      expect((save.body as { startingBalance: number }).startingBalance).toBeGreaterThan(0);
    });

    // KNOWN DEFECT: Save is wired to both the button click and the form submit, so one press
    // sends the update twice.
    // Ticket: BAL-15
    it('one press of Save sends the starting balance once', async () => {
      reply('put', `accounts/${ACCOUNT_ID}`, makeAccount({ startingBalance: 10 }));
      const { wrapper } = await mountTransactions({
        accounts: [makeAccount({ startingBalance: null })]
      });
      await typeInto(wrapper, 'starting-balance', '1000');
      await clickButton(wrapper, 'Save');
      await settle(5);
      expect(sent('put', `/accounts/${ACCOUNT_ID}`)).toHaveLength(1);
    });

    // KNOWN DEFECT: StartingBalance catches a failed save and only logs it; the user is not told.
    // Ticket: BAL-15
    it('a failed starting balance save tells the user', async () => {
      reply('put', `accounts/${ACCOUNT_ID}`, { message: 'Server error' }, 500);
      const { wrapper } = await mountTransactions({
        accounts: [makeAccount({ startingBalance: null })]
      });
      await typeInto(wrapper, 'starting-balance', '1000');
      await clickButton(wrapper, 'Save');
      await waitFor(() => {
        if (alertTexts().length === 0) throw new Error('no message shown');
      });
    });
  });

  describe('keyboard and navigation', () => {
    it('moves to the next and previous accounts with ] and [', async () => {
      const accounts = [makeAccount(), makeAccount({ id: 'acc-2', name: 'Savings' })];
      const { router } = await mountTransactions({ accounts });
      await pressKey(']');
      expect(router.currentRoute.value.path).toBe('/app/accounts/acc-2');
      await pressKey('[');
      expect(router.currentRoute.value.path).toBe('/app/accounts/acc-1');
    });

    // KNOWN DEFECT: the view matches the raw key, so a real Shift+N (key "N") never opens a new
    // transaction, though the shortcut help lists "Shift + N - New transaction".
    // Ticket: BAL-25
    it('Shift+N opens a new transaction', async () => {
      const { router } = await mountTransactions();
      await pressKey('N', { shift: true });
      expect(router.currentRoute.value.path).toBe(`/app/accounts/${ACCOUNT_ID}/transactions/`);
    });

    it('asks to open settings on Ctrl+,', async () => {
      const { router } = await mountTransactions();
      const pushed = recordPushes(router);
      await pressKey(',', { ctrl: true });
      expect(pushed).toHaveBeenCalledWith('/app/settings');
    });

    it('shows the keyboard shortcuts on ?', async () => {
      await mountTransactions();
      await pressKey('?', { shift: true });
      expect(dialogText()).toContain('Keyboard Shortcuts');
      expect(dialogText()).toContain('New transaction');
      await answerDialog('OK');
    });

    it('opens the filter panel on /', async () => {
      const { wrapper } = await mountTransactions();
      expect(filterOpen(wrapper)).toBe(false);
      await pressKey('/');
      expect(filterOpen(wrapper)).toBe(true);
    });

    // KNOWN DEFECT: while the filter is open, doKeyAction returns before the "/" toggle, so "/"
    // cannot close the panel although the help says "Toggle filter".
    // Ticket: BAL-25
    it('/ closes the filter panel when it is open', async () => {
      const { wrapper } = await mountTransactions();
      await pressKey('/');
      await pressKey('/');
      expect(filterOpen(wrapper)).toBe(false);
    });

    it('goes to the totals from the toolbar', async () => {
      const { router } = await mountTransactions();
      expect(toolbarActionNames()).toEqual(expect.arrayContaining(['ClearTransactions', 'TransactionsTotals', 'TransactionsFilter']));
      await runToolbarAction('TransactionsTotals');
      expect(router.currentRoute.value.path).toBe(`/app/accounts/${ACCOUNT_ID}/totals`);
    });

    it('opens a new transaction from the add button', async () => {
      const { wrapper, router } = await mountTransactions();
      wrapper.element.querySelector<HTMLElement>('[data-testid="new-transaction"]').click();
      await settle();
      expect(router.currentRoute.value.path).toBe(`/app/accounts/${ACCOUNT_ID}/transactions/`);
    });

    it('opens a transaction when its row is tapped', async () => {
      const { wrapper, router } = await mountTransactions({ transactions: [makeTransaction({ notes: null })] });
      tapRow(wrapper, 't-1', 'Groceries');
      await settle();
      expect(router.currentRoute.value.path).toBe(`/app/accounts/${ACCOUNT_ID}/transactions/t-1`);
    });

    it('does not load transactions for an account that does not exist', async () => {
      await mountTransactions({ route: '/app/accounts/acc-missing', waitUntilLoaded: false });
      await settle(5);
      expect(sentTo(transactionsPath('acc-missing'))).toHaveLength(0);
    });
  });

  describe('clearing and deleting transactions', () => {
    // Ticket: BAL-40
    it('clear mode with no transactions logs no error', async () => {
      const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
      await mountTransactions({ transactions: [] });
      await runToolbarAction('ClearTransactions');
      await settle();
      expect(errors).not.toHaveBeenCalled();
      errors.mockRestore();
    });

    it('clears a transaction on a left swipe and takes it off the list', async () => {
      reply('put', 'transactions/t-1', makeTransaction({ cleared: true, notes: null }));
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction({ notes: null })] });
      await completeSwipe(wrapper, 'transaction-t-1', 'left');
      await waitFor(() => {
        if (sent('put', '/transactions/t-1').length === 0) throw new Error('change not sent');
        if (row(wrapper, 't-1')) throw new Error('row still listed');
      });
      expect(sent('put', '/transactions/t-1')[0].body).toMatchObject({ id: 't-1', cleared: true });
    });

    it('deletes a transaction on a right swipe and takes it off the list', async () => {
      reply('delete', 'transactions/t-1', {});
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await completeSwipe(wrapper, 'transaction-t-1', 'right');
      await waitFor(() => {
        if (sent('delete', '/transactions/t-1').length === 0) throw new Error('delete not sent');
        if (row(wrapper, 't-1')) throw new Error('row still listed');
      });
      expect(sent('delete', '/transactions/t-1')).toHaveLength(1);
    });

    it('clears several selected transactions from clear mode', async () => {
      reply('put', 'transactions/t-1', makeTransaction({ cleared: true, notes: null }));
      reply('put', 'transactions/t-2', makeTransaction({ id: 't-2', name: 'Paycheck', cleared: true, notes: null }));
      const { wrapper } = await mountTransactions({
        transactions: [makeTransaction({ notes: null }), makeTransaction({ id: 't-2', name: 'Paycheck', notes: null })]
      });
      await runToolbarAction('ClearTransactions');
      const clearButton = () => button(wrapper.element, 'Clear Selected Transactions');
      expect(clearButton()?.hasAttribute('disabled')).toBe(true);

      tapRow(wrapper, 't-1', 'Groceries');
      await settle();
      tapRow(wrapper, 't-2', 'Paycheck');
      await settle();
      expect(clearButton()?.hasAttribute('disabled')).toBe(false);

      await clickButton(wrapper, 'Clear Selected Transactions');
      await waitFor(() => {
        if (sent('put').length < 2) throw new Error('both changes not sent');
        if (row(wrapper, 't-1') || row(wrapper, 't-2')) throw new Error('rows still listed');
      });
      expect(sent('put').map((r) => r.url.pathname).sort()).toEqual(['/api/v1/transactions/t-1', '/api/v1/transactions/t-2']);
    });

    it('keeps the transaction in the list when clearing fails', async () => {
      reply('put', 'transactions/t-1', { message: 'Server error' }, 500);
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction({ notes: null })] });
      await completeSwipe(wrapper, 'transaction-t-1', 'left');
      await settle(5);
      expect(row(wrapper, 't-1')).not.toBeNull();
    });

    // KNOWN DEFECT: a failed clear is swallowed (doClearTransaction catches and ignores), so the
    // user gets no message.
    // Ticket: BAL-19
    it('a failed clear tells the user', async () => {
      reply('put', 'transactions/t-1', { message: 'Server error' }, 500);
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction({ notes: null })] });
      await completeSwipe(wrapper, 'transaction-t-1', 'left');
      await waitFor(() => {
        if (alertTexts().length === 0) throw new Error('no message shown');
      });
    });

    // KNOWN DEFECT: a transaction with a note cannot be cleared. Its object is a Vue reactive proxy
    // with a nested notes object, which IndexedDB cannot store, so the save throws, the error is
    // swallowed, and no request is sent. Confirm in a browser before fixing.
    // Ticket: BAL-16
    it('clearing a transaction that has a note sends the change', async () => {
      reply('put', 'transactions/t-1', makeTransaction({ cleared: true }));
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await completeSwipe(wrapper, 'transaction-t-1', 'left');
      await waitFor(() => {
        if (sent('put', '/transactions/t-1').length === 0) throw new Error('no change sent');
      });
    });

    it('keeps the transaction when deleting fails', async () => {
      reply('delete', 'transactions/t-1', { message: 'Server error' }, 500);
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await completeSwipe(wrapper, 'transaction-t-1', 'right');
      await settle(5);
      expect(row(wrapper, 't-1')).not.toBeNull();
    });

    // KNOWN DEFECT: a failed delete is swallowed by doDeleteTransaction with no message.
    // Ticket: BAL-19
    it('a failed delete tells the user', async () => {
      reply('delete', 'transactions/t-1', { message: 'Server error' }, 500);
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await completeSwipe(wrapper, 'transaction-t-1', 'right');
      await waitFor(() => {
        if (alertTexts().length === 0) throw new Error('no message shown');
      });
    });
  });

  describe('filtering', () => {
    it('filters by name and says what is being searched for', async () => {
      reply('get', transactionsPath(), [makeTransaction({ notes: null })]);
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await pressKey('/');
      await filterByName(wrapper, 'Groc');
      expect(sentTo(transactionsPath()).at(-1).url.searchParams.get('name')).toBe('Groc');
      expect(wrapper.element.querySelector('[data-testid="name-filter-header"]')?.textContent).toContain('Groc');
    });

    it('removes the name filter from the header', async () => {
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await pressKey('/');
      await filterByName(wrapper, 'Groc');
      expect(wrapper.element.querySelector('[data-testid="name-filter-header"]')).not.toBeNull();

      wrapper.element.querySelector<HTMLElement>('[data-testid="clear-name-filter"]').click();
      await waitFor(() => {
        if (wrapper.element.querySelector('[data-testid="name-filter-header"]')) throw new Error('header still shown');
      });
      // The view re-applies the filter after a short timer.
      await new Promise((resolve) => { setTimeout(resolve, 120); });
      await settle(3);
      expect(sentTo(transactionsPath()).at(-1).url.searchParams.get('name')).toBeFalsy();
    });

    it('does not apply a name typed in when the user cancels the filter', async () => {
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction()] });
      await pressKey('/');
      const input = fieldByLabel(wrapper.element, 'Filter by Transaction Name');
      input.value = 'Groc';
      input.dispatchEvent(new Event('input'));
      await settle();
      await clickButton(wrapper, /^cancel$/i);
      await waitFor(() => {
        if (filterOpen(wrapper)) throw new Error('filter still open');
      });
      expect(wrapper.element.querySelector('[data-testid="name-filter-header"]')).toBeNull();
    });
  });

  describe('loading more', () => {
    it('adds the next page of transactions to the list', async () => {
      const { wrapper } = await mountTransactions({ transactions: [makeTransaction({ notes: null })] });
      reply('get', transactionsPath(), [makeTransaction({ id: 't-9', name: 'Older item', notes: null })]);
      const done = await loadMore(wrapper);
      expect(row(wrapper, 't-9')?.textContent).toContain('Older item');
      expect(done).toHaveBeenCalled();
    });
  });

  describe('requests', () => {
    it('asks for the account balance and its transactions when it opens', async () => {
      await mountTransactions();
      const paths = requests.map((r) => r.url.pathname);
      expect(paths).toContain(`/api/v1/accounts/${ACCOUNT_ID}`);
      expect(paths).toContain(`/api/v1/${transactionsPath()}`);
    });
  });
});
