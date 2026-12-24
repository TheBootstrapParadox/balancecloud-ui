import { mountWithApp, useApp, reply, networkError } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { BASE } from '../../helpers/server';
import AccountDetails from 'src/views/AccountDetails.vue';
import {
  absorbUnhandledRejections, alertTexts, answerDialog, bodyText, button, clickButton, dialogText,
  makeAccount, openSelect, pickOption, resizeTo, runToolbarAction, sent, sentTo, settle,
  toolbarActionNames, typeInto, waitFor
} from '../../helpers/ui-accounts';

useApp();

const ACCOUNT = `${BASE}/accounts/acc-1`;
const TYPES = [
  { id: 1, name: 'Checking' },
  { id: 2, name: 'Credit' },
  { id: 3, name: 'Savings' }
];

/** Mount the form and wait for it to be ready (the form only renders once loaded). */
async function mountDetails(route: string, viewport: 'phone' | 'desktop' = 'desktop') {
  if (viewport === 'phone') await resizeTo('phone');
  const mounted = await mountWithApp(AccountDetails, { route, page: true, viewport });
  await waitFor(() => {
    if (!mounted.wrapper.element.querySelector('[data-testid="account-form"]')) {
      throw new Error('form not shown yet');
    }
  });
  return mounted;
}

const field = (root: { element: Element }, testid: string) => root.element.querySelector<HTMLInputElement>(`[data-testid="${testid}"]`);

describe('AccountDetails', () => {
  it('shows an empty form for a new account, without a delete action', async () => {
    reply('get', 'accounttypes', TYPES);
    const { wrapper } = await mountDetails('/app/accounts/detail/');
    expect(field(wrapper, 'account-name').value).toBe('');
    expect(field(wrapper, 'starting-balance')).not.toBeNull();
    expect(button(wrapper.element, 'Delete Account')).toBeNull();
    expect(button(wrapper.element, 'Add')).not.toBeNull();
    expect(button(wrapper.element, /^cancel$/i)).not.toBeNull();
  });

  it('offers the account types from the server', async () => {
    reply('get', 'accounttypes', TYPES);
    const { wrapper } = await mountDetails('/app/accounts/detail/');
    await openSelect(wrapper, 'account-type');
    await pickOption('Savings');
    expect(sent('get', '/accounttypes')).toHaveLength(1);
  });

  it('loads an existing account into the form, with delete available', async () => {
    reply('get', 'accounts/acc-1', makeAccount());
    reply('get', 'accounttypes', TYPES);
    const { wrapper } = await mountDetails('/app/accounts/detail/acc-1');
    expect(field(wrapper, 'account-name').value).toBe('Checking');
    expect(button(wrapper.element, 'Delete Account')).not.toBeNull();
    expect(button(wrapper.element, 'Save')).not.toBeNull();
  });

  it('adds a new account with the chosen type and returns to the previous page', async () => {
    reply('get', 'accounttypes', TYPES);
    reply('post', `${BASE}/accounts`, makeAccount({ id: 'acc-new', name: 'Rainy Day' }), 201);
    reply('get', 'accounts', [makeAccount({ id: 'acc-new', name: 'Rainy Day' })]);
    const { wrapper, router } = await mountDetails('/app/accounts/detail/');
    await router.push('/app/accounts');
    await router.push('/app/accounts/detail/');
    await typeInto(wrapper, 'account-name', 'Rainy Day');
    await openSelect(wrapper, 'account-type');
    await pickOption('Savings');
    await clickButton(wrapper, 'Add');
    await settle(5);

    expect(sent('post', '/accounts')[0].body).toMatchObject({ name: 'Rainy Day', accountTypeId: 3 });
    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });

  it('saves changes to an existing account', async () => {
    reply('get', 'accounts/acc-1', makeAccount());
    reply('get', 'accounttypes', TYPES);
    reply('put', 'accounts/acc-1', makeAccount({ name: 'Everyday' }));
    reply('get', 'accounts', [makeAccount({ name: 'Everyday' })]);
    const { wrapper } = await mountDetails('/app/accounts/detail/acc-1');
    await typeInto(wrapper, 'account-name', 'Everyday');
    await clickButton(wrapper, 'Save');
    await settle(5);
    expect(sent('put', '/accounts/acc-1')[0].body).toMatchObject({ id: 'acc-1', name: 'Everyday' });
  });

  it('saves from the toolbar on a phone, where the in-page buttons are hidden', async () => {
    reply('get', 'accounts/acc-1', makeAccount());
    reply('get', 'accounttypes', TYPES);
    reply('put', 'accounts/acc-1', makeAccount({ name: 'Phone Name' }));
    reply('get', 'accounts', [makeAccount({ name: 'Phone Name' })]);
    const { wrapper } = await mountDetails('/app/accounts/detail/acc-1', 'phone');
    expect(button(wrapper.element, 'Save')).toBeNull();
    expect(toolbarActionNames()).toContain('Add');
    await typeInto(wrapper, 'account-name', 'Phone Name');
    await runToolbarAction('Add');
    await settle(5);
    expect(sent('put', '/accounts/acc-1')[0].body).toMatchObject({ name: 'Phone Name' });
  });

  it('keeps the form open with the typed values when a save fails', async () => {
    reply('get', 'accounttypes', TYPES);
    reply('post', `${BASE}/accounts`, { message: 'Name is taken' }, 400);
    const { wrapper, router } = await mountDetails('/app/accounts/detail/');
    await router.push('/app/accounts');
    await router.push('/app/accounts/detail/');
    await typeInto(wrapper, 'account-name', 'Rainy Day');
    await clickButton(wrapper, 'Add');
    await settle(5);
    expect(field(wrapper, 'account-name').value).toBe('Rainy Day');
    expect(router.currentRoute.value.path).toBe('/app/accounts/detail/');
  });

  // KNOWN DEFECT: a failed save reaches messages.apiError with the AxiosError itself, which has no
  // status or statusText, so the user is shown "An error has occurred during the request: undefined".
  // Ticket: BAL-18
  it('a failed save shows a readable message, not "undefined"', async () => {
    reply('get', 'accounttypes', TYPES);
    reply('post', `${BASE}/accounts`, { message: 'Name is taken' }, 400);
    const { wrapper } = await mountDetails('/app/accounts/detail/');
    await typeInto(wrapper, 'account-name', 'Rainy Day');
    await clickButton(wrapper, 'Add');
    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('no message shown');
      if (alertTexts().join(' ').includes('undefined')) throw new Error('message says undefined');
    });
  });

  // KNOWN DEFECT: no check on the name, so an account with no name is sent to the server and the
  // user is told nothing before it is saved.
  // Ticket: BAL-23
  it('an account without a name is not saved and the user is asked for one', async () => {
    reply('get', 'accounttypes', TYPES);
    const { wrapper } = await mountDetails('/app/accounts/detail/');
    await clickButton(wrapper, 'Add');
    await settle(5);
    expect(sent('post', '/accounts')).toHaveLength(0);
    expect(alertTexts().length).toBeGreaterThan(0);
  });

  it('deletes the account after the user confirms', async () => {
    reply('get', 'accounts/acc-1', makeAccount());
    reply('get', 'accounttypes', TYPES);
    reply('delete', 'accounts/acc-1', {}, 200);
    reply('get', 'accounts', []);
    const { wrapper, router } = await mountDetails('/app/accounts/detail/acc-1');
    await router.push('/app/accounts/acc-1');
    await router.push('/app/accounts/detail/acc-1');
    await clickButton(wrapper, 'Delete Account');
    // Ticket: BAL-6 - the prompt names the account and the button names the action.
    expect(dialogText()).toContain('Delete the account');
    expect(dialogText()).toContain('This cannot be undone.');
    await answerDialog('Delete account');
    await settle(5);
    expect(sent('delete', '/accounts/acc-1')).toHaveLength(1);
    expect(router.currentRoute.value.path).toBe('/app/accounts/acc-1');
  });

  it('keeps the account when the user cancels the delete', async () => {
    reply('get', 'accounts/acc-1', makeAccount());
    reply('get', 'accounttypes', TYPES);
    const { wrapper } = await mountDetails('/app/accounts/detail/acc-1');
    await clickButton(wrapper, 'Delete Account');
    await answerDialog('Cancel');
    await settle(3);
    expect(sentTo('/accounts/acc-1').filter((r) => r.method === 'DELETE')).toHaveLength(0);
    expect(field(wrapper, 'account-name').value).toBe('Checking');
  });

  it('goes back on Cancel without saving', async () => {
    reply('get', 'accounttypes', TYPES);
    const { wrapper, router } = await mountDetails('/app/accounts/detail/');
    await router.push('/app/accounts');
    await router.push('/app/accounts/detail/');
    await typeInto(wrapper, 'account-name', 'Not saved');
    await clickButton(wrapper, /^cancel$/i);
    await settle();
    expect(sent('post', '/accounts')).toHaveLength(0);
    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });

  // KNOWN DEFECT: when the account cannot be loaded the page stays blank: no form, no message.
  // Ticket: BAL-19
  it('an account that cannot be loaded says so', async () => {
    absorbUnhandledRejections();
    reply('get', 'accounts/acc-1', { message: 'Not found' }, 404);
    reply('get', 'accounttypes', TYPES);
    await mountWithApp(AccountDetails, { route: '/app/accounts/detail/acc-1', page: true });
    await waitFor(() => {
      if (alertTexts().length === 0 && !bodyText().includes('could not')) throw new Error('nothing shown');
    });
  });

  it('does not show an editable form when the account cannot be loaded', async () => {
    absorbUnhandledRejections();
    networkError('get', 'accounts/acc-1');
    reply('get', 'accounttypes', TYPES);
    const { wrapper } = await mountWithApp(AccountDetails, { route: '/app/accounts/detail/acc-1', page: true });
    await settle(5);
    expect(wrapper.element.querySelector('[data-testid="account-form"]')).toBeNull();
  });
});
