import { mountWithApp, useApp, reply, networkError, server } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { http } from 'msw';
import { BASE } from '../../helpers/server';
import AccountsList from 'src/views/AccountsList.vue';
import { db } from 'src/services/localDb';
import Storage from 'src/utils/storage';
import { useAuthStore } from 'src/stores/authStore';
import {
  absorbUnhandledRejections, alertTexts, bodyText, findByText, makeAccount, pressKey, settle, waitFor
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

const ACCOUNTS = `${BASE}/accounts`;

/** Mount the list and wait until the accounts have arrived (or the placeholder is gone). */
async function mountList(route = '/app/accounts', { waitUntilLoaded = true, setup = undefined }: { waitUntilLoaded?: boolean; setup?: () => void } = {}) {
  const mounted = await mountWithApp(AccountsList, { route, page: true, setup });
  if (waitUntilLoaded) {
    await waitFor(() => {
      if (mounted.wrapper.element.querySelector('[data-testid="accounts-loading"]')) {
        throw new Error('still loading');
      }
    });
  }
  return mounted;
}

/** The row for an account, found by its data-testid. */
const row = (wrapper: { element: Element }, id: string) => wrapper.element.querySelector<HTMLElement>(`[data-testid="account-${id}"]`);

describe('AccountsList', () => {
  it('shows placeholder rows while the accounts load', async () => {
    server.use(http.get(ACCOUNTS, () => new Promise(() => {})));
    const { wrapper } = await mountList('/app/accounts', { waitUntilLoaded: false });
    expect(wrapper.element.querySelector('[data-testid="accounts-loading"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="accounts-loading"]').children).toHaveLength(4);
    expect(bodyText()).not.toContain('No Accounts Yet');
  });

  it('lists each account with its type and available balance', async () => {
    reply('get', 'accounts', [makeAccount(), makeAccount({
      id: 'acc-2',
      name: 'Visa',
      accountType: { id: 2, name: 'Credit' },
      balance: { id: 'bal-2', accountId: 'acc-2', amount: 80, futureAmount: 80 }
    })]);
    const { wrapper } = await mountList();
    expect(row(wrapper, 'acc-1')?.textContent).toContain('Checking');
    expect(row(wrapper, 'acc-1')?.textContent).toContain('Available Balance:');
    expect(row(wrapper, 'acc-1')?.textContent).toContain('250.00');
    expect(row(wrapper, 'acc-2')?.textContent).toContain('Visa');
    expect(row(wrapper, 'acc-2')?.textContent).toContain('80.00');
    expect(wrapper.element.querySelector('[data-testid="accounts-loading"]')).toBeNull();
    expect(bodyText()).not.toContain('No Accounts Yet');
  });

  it('shows the future balance only when it differs from the available balance', async () => {
    reply('get', 'accounts', [
      makeAccount({ balance: { id: 'b', accountId: 'acc-1', amount: 250, futureAmount: 300 } }),
      makeAccount({ id: 'acc-2', name: 'Savings' })
    ]);
    const { wrapper } = await mountList();
    expect(row(wrapper, 'acc-1')?.textContent).toContain('Future Balance:');
    expect(row(wrapper, 'acc-1')?.textContent).toContain('300.00');
    expect(row(wrapper, 'acc-2')?.textContent).not.toContain('Future Balance:');
  });

  it('shows a red amount for an overdrawn bank account and not for a credit card', async () => {
    reply('get', 'accounts', [
      makeAccount({ balance: { id: 'b', accountId: 'acc-1', amount: -40, futureAmount: -40 } }),
      makeAccount({
        id: 'acc-2',
        name: 'Visa',
        accountType: { id: 2, name: 'Credit' },
        balance: { id: 'b2', accountId: 'acc-2', amount: -40, futureAmount: -40 }
      })
    ]);
    const { wrapper } = await mountList();
    // The colour is the app's own class on the amount, not a library class.
    expect(findByText(row(wrapper, 'acc-1') as HTMLElement, /40\.00/)?.classList.contains('red')).toBe(true);
    expect(findByText(row(wrapper, 'acc-2') as HTMLElement, /40\.00/)?.classList.contains('red')).toBe(false);
  });

  it('says there are no accounts yet and invites the user to create one', async () => {
    reply('get', 'accounts', []);
    const { wrapper } = await mountList();
    expect(bodyText()).toContain('No Accounts Yet');
    expect(bodyText()).toContain("Why don't you begin by creating an account?");
    // Ticket: BAL-6 - the empty state gives a next step, not just a hint.
    expect(wrapper.element.querySelector('[data-testid="no-accounts"] [data-testid="create-first-account"]')?.textContent).toContain('Create an account');
    expect(wrapper.element.querySelector('[data-testid="accounts-loading"]')).toBeNull();
  });

  it('shows the accounts saved on this device when the server cannot be reached', async () => {
    await seedSignedInCache();
    await db.accounts.bulkPut([makeAccount({ name: 'Cached Checking' })]);
    networkError('get', 'accounts');
    const { wrapper } = await mountList('/app/accounts', { setup: signedIn });
    expect(row(wrapper, 'acc-1')?.textContent).toContain('Cached Checking');
    expect(bodyText()).not.toContain('No Accounts Yet');
  });

  // KNOWN DEFECT: when the server rejects the request, the error is re-thrown from
  // accountsStore.getAccounts and nothing catches it here, so the placeholder rows never go away
  // and the user gets no message.
  // Ticket: BAL-19
  it('a server error while loading shows an error, not endless placeholders', async () => {
    absorbUnhandledRejections();
    reply('get', 'accounts', { message: 'Server error' }, 500);
    const { wrapper } = await mountList('/app/accounts', { waitUntilLoaded: false });
    await waitFor(() => {
      if (wrapper.element.querySelector('[data-testid="accounts-loading"]')) throw new Error('still loading');
      if (alertTexts().length === 0) throw new Error('no error message');
    });
  });

  it('does not say there are no accounts when the list failed to load', async () => {
    absorbUnhandledRejections();
    reply('get', 'accounts', { message: 'Server error' }, 500);
    const { wrapper } = await mountList('/app/accounts', { waitUntilLoaded: false });
    await settle(5);
    expect(bodyText()).not.toContain('No Accounts Yet');
    expect(wrapper.element.querySelector('[data-testid="no-accounts"]')).toBeNull();
  });

  // KNOWN DEFECT: with no server and nothing saved on the device, the list shows the empty
  // state, which reads as "you have no accounts" rather than "could not load".
  // Ticket: BAL-19
  it('offline with nothing saved says the accounts could not be loaded', async () => {
    networkError('get', 'accounts');
    await mountList('/app/accounts', { waitUntilLoaded: false });
    await waitFor(() => {
      if (!bodyText().toLowerCase().includes('could not') && !bodyText().toLowerCase().includes('offline')) {
        throw new Error('no offline message');
      }
    });
  });

  it('opens an account when its row is tapped', async () => {
    reply('get', 'accounts', [makeAccount()]);
    const { wrapper, router } = await mountList();
    row(wrapper, 'acc-1')?.click();
    await settle();
    expect(router.currentRoute.value.path).toBe('/app/accounts/acc-1');
  });

  it('opens the account settings from the icon without opening the account', async () => {
    reply('get', 'accounts', [makeAccount()]);
    const { wrapper, router } = await mountList();
    wrapper.element.querySelector<HTMLElement>('[data-testid="account-settings-acc-1"]').click();
    await settle();
    expect(router.currentRoute.value.path).toBe('/app/accounts/detail/acc-1');
  });

  it('opens a new account form from the add button', async () => {
    reply('get', 'accounts', []);
    const { wrapper, router } = await mountList();
    wrapper.element.querySelector<HTMLElement>('[data-testid="new-account"]').click();
    await settle();
    expect(router.currentRoute.value.path).toBe('/app/accounts/detail/');
  });

  it('opens a new account form on Shift+N', async () => {
    reply('get', 'accounts', [makeAccount()]);
    const { router } = await mountList();
    await pressKey('N', { shift: true });
    expect(router.currentRoute.value.path).toBe('/app/accounts/detail/');
  });

  it('ignores N without Shift', async () => {
    reply('get', 'accounts', [makeAccount()]);
    const { router } = await mountList();
    await pressKey('n');
    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });
});
