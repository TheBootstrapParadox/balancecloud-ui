import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import NavigationLink from 'src/components/NavigationLink.vue';

useApp();

const linkTo = (text: string) => ui.findByText(text)?.closest('a');

describe('NavigationLink', () => {
  it('shows the title and caption', async () => {
    await mountWithApp(NavigationLink, { props: { title: 'Settings', caption: 'Currency and theme', link: '/app/settings' } });
    expect(ui.findByText('Settings')).not.toBeNull();
    expect(ui.findByText('Currency and theme')).not.toBeNull();
  });

  it('shows the icon when one is given', async () => {
    await mountWithApp(NavigationLink, { props: { title: 'Settings', icon: 'settings', link: '/app/settings' } });
    expect(ui.findByText('settings')).not.toBeNull();
  });

  it('links to its destination', async () => {
    await mountWithApp(NavigationLink, { props: { title: 'Settings', link: '/app/settings' } });
    expect(linkTo('Settings')?.getAttribute('href')).toContain('/app/settings');
  });

  it('navigates to its destination when clicked', async () => {
    const { router } = await mountWithApp(NavigationLink, { props: { title: 'Settings', link: '/app/settings' } });
    await ui.clickEl(linkTo('Settings') as HTMLElement);
    expect(router.currentRoute.value.path).toBe('/app/settings');
  });

  it('shows a badge only when asked to', async () => {
    const { wrapper } = await mountWithApp(NavigationLink, { props: { title: 'Settings', link: '/app/settings', badge: true } });
    expect(ui.badgeIn(wrapper.element)).not.toBeNull();
  });

  it('shows no badge by default', async () => {
    const { wrapper } = await mountWithApp(NavigationLink, { props: { title: 'Settings', link: '/app/settings' } });
    expect(ui.badgeIn(wrapper.element)).toBeNull();
  });

  it('lists its children inside a group, each linking to its own destination', async () => {
    await mountWithApp(NavigationLink, {
      props: {
        title: 'Accounts',
        icon: 'account_balance',
        children: [
          { title: 'Checking', link: '/app/accounts/detail/1' },
          { title: 'Savings', link: '/app/accounts/detail/2' }
        ]
      }
    });
    expect(ui.findByText('Accounts')).not.toBeNull();
    expect(linkTo('Checking')?.getAttribute('href')).toContain('/app/accounts/detail/1');
    expect(linkTo('Savings')?.getAttribute('href')).toContain('/app/accounts/detail/2');
  });
});
