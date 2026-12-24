import { useApp, mountWithApp } from '../../helpers/mount';
import { iconButton, queryButton, button, settle } from '../../helpers/ui-views';
import { describe, it, expect, vi } from 'vitest';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useSyncStore } from 'src/stores/syncStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import MainLayout from 'src/views/Layout/MainLayout.vue';

useApp();

const accounts = [{ id: 'a1', name: 'Checking', accountType: { name: 'Checking' } }];
const seed = () => { useAccountsStore().accounts = accounts as never; };

describe('MainLayout', () => {
  it('shows the current page title in the toolbar', async () => {
    const { wrapper } = await mountWithApp(MainLayout, {
      route: '/app/accounts',
      setup: () => {
        seed();
        useToolbarStore().setToolbarTitle('Recurring Transactions');
      }
    });
    await settle();

    expect(wrapper.text()).toContain('Recurring Transactions');
  });

  it('shows the navigation menu on the desktop', async () => {
    const { wrapper } = await mountWithApp(MainLayout, { route: '/app/accounts', setup: seed });
    await settle();

    expect(wrapper.text()).toContain('Recurring Transactions');
    expect(wrapper.text()).toContain('Sign Out');
    expect(queryButton('Menu')).toBeNull();
  });

  it('offers a menu button on a phone', async () => {
    await mountWithApp(MainLayout, { route: '/app/accounts', setup: seed, viewport: 'phone' });
    await settle();

    expect(button('Menu')).toBeTruthy();
  });

  it('shows an offline notice when the connection drops, and removes it when back online', async () => {
    const { wrapper } = await mountWithApp(MainLayout, { route: '/app/accounts', setup: seed });
    await settle();
    expect(wrapper.text()).not.toContain('You are offline');

    window.dispatchEvent(new Event('offline'));
    await settle();
    expect(wrapper.text()).toContain('showing locally cached data');

    window.dispatchEvent(new Event('online'));
    await settle();
    expect(wrapper.text()).not.toContain('You are offline');
  });

  it('shows a sync indicator while data is syncing', async () => {
    const { wrapper } = await mountWithApp(MainLayout, {
      route: '/app/accounts',
      setup: () => {
        seed();
        useSyncStore().setSyncingState(true);
      }
    });
    await settle();

    expect(wrapper.find('[data-cy="sync-spinner"]').exists()).toBe(true);
  });

  it('hides the sync indicator when nothing is syncing', async () => {
    const { wrapper } = await mountWithApp(MainLayout, { route: '/app/accounts', setup: seed });
    await settle();

    expect(wrapper.find('[data-cy="sync-spinner"]').exists()).toBe(false);
  });

  it('shows a back button only when the page asks for one, and goes back', async () => {
    const { router, wrapper } = await mountWithApp(MainLayout, {
      route: '/app/accounts',
      setup: () => {
        seed();
        useToolbarStore().setToolbarBackButtonVisibility(true);
      }
    });
    await settle();
    const back = vi.spyOn(router, 'go');

    expect(queryButton('Back')).not.toBeNull();
    button('Back').click();
    await settle();

    expect(back).toHaveBeenCalledWith(-1);
  });

  it('has no back button by default', async () => {
    const { wrapper } = await mountWithApp(MainLayout, { route: '/app/accounts', setup: seed });
    await settle();

    expect(queryButton('Back')).toBeNull();
  });

  it('runs the action a page puts in the toolbar when it is pressed', async () => {
    const save = vi.fn();
    await mountWithApp(MainLayout, {
      route: '/app/settings',
      setup: () => {
        seed();
        useToolbarStore().addToolbarActionButton({
          button: { name: 'Save', icon: 'done', dataButtonType: 'toolbar-save-button', clickHandler: save },
          end: true
        });
      }
    });
    await settle();

    iconButton('done').click();
    await settle();

    expect(save).toHaveBeenCalledTimes(1);
  });

  it('passes key presses to the key event store, in lower case', async () => {
    await mountWithApp(MainLayout, { route: '/app/accounts', setup: seed });
    await settle();

    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft', bubbles: true }));
    await settle();

    expect(useKeyeventsStore().latestKey?.key).toBe('arrowleft');
  });
});
