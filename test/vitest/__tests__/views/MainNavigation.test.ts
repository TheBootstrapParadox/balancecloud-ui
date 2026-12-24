import { useApp, mountWithApp } from '../../helpers/mount';
import { clickText, settle } from '../../helpers/ui-views';
import { describe, it, expect } from 'vitest';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useAuthStore } from 'src/stores/authStore';
import MainNavigation from 'src/views/Layout/MainNavigation.vue';

useApp();

const accounts = [
  { id: 'a1', name: 'Checking', accountType: { name: 'Checking' } },
  { id: 'a2', name: 'Rainy day', accountType: { name: 'Savings' } }
];

describe('MainNavigation', () => {
  it('lists the sections of the app', async () => {
    const { wrapper } = await mountWithApp(MainNavigation, {
      route: '/app/accounts', setup: () => { useAccountsStore().accounts = accounts as never; }
    });
    await settle();

    expect(wrapper.text()).toContain('Accounts');
    expect(wrapper.text()).toContain('Recurring Transactions');
    expect(wrapper.text()).toContain('Settings');
    expect(wrapper.text()).toContain('Contact Us');
    expect(wrapper.text()).toContain('Sign Out');
  });

  it('lists each account under Accounts', async () => {
    const { wrapper } = await mountWithApp(MainNavigation, {
      route: '/app/accounts', setup: () => { useAccountsStore().accounts = accounts as never; }
    });
    await settle();

    expect(wrapper.text()).toContain('Checking');
    expect(wrapper.text()).toContain('Rainy day');
  });

  it('shows only the top-level sections when there are no accounts yet', async () => {
    const { wrapper } = await mountWithApp(MainNavigation, { route: '/app/accounts' });
    await settle();

    expect(wrapper.text()).toContain('Accounts');
    expect(wrapper.text()).not.toContain('Checking');
    expect(wrapper.text()).toContain('Settings');
  });

  it('opens a section when it is tapped', async () => {
    const { router, wrapper } = await mountWithApp(MainNavigation, {
      route: '/app/accounts', setup: () => { useAccountsStore().accounts = accounts as never; }
    });
    await settle();

    await clickText('Settings', wrapper.element as HTMLElement);

    expect(router.currentRoute.value.path).toBe('/app/settings');
  });

  it('opens an account when it is tapped', async () => {
    const { router, wrapper } = await mountWithApp(MainNavigation, {
      route: '/app/accounts', setup: () => { useAccountsStore().accounts = accounts as never; }
    });
    await settle();

    await clickText('Rainy day', wrapper.element as HTMLElement);

    expect(router.currentRoute.value.path).toBe('/app/accounts/a2');
  });

  it('signs the user out from the menu', async () => {
    const { wrapper } = await mountWithApp(MainNavigation, {
      route: '/app/accounts',
      setup: () => {
        useAccountsStore().accounts = accounts as never;
        useAuthStore().accessToken = 'token';
      }
    });
    await settle();

    await clickText('Sign Out', wrapper.element as HTMLElement);
    await settle();

    expect(useAuthStore().accessToken).toBeNull();
  });
});
