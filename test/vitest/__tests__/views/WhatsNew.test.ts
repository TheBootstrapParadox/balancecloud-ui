import { useApp, mountWithApp, reply, networkError } from '../../helpers/mount';
import { settle, captureUnhandledRejections } from '../../helpers/ui-views';
import { describe, it, expect } from 'vitest';
import WhatsNew from 'src/views/WhatsNew.vue';

useApp();

const releases = [
  { version: '2.1.0', versionType: 'client', updates: 'Added **dark mode** support' },
  { version: '1.4.0', versionType: 'server', updates: '- Faster sync' }
];

describe('WhatsNew', () => {
  it('shows each client and server release with its version and rendered notes', async () => {
    reply('get', 'new', releases);
    const { wrapper } = await mountWithApp(WhatsNew, { route: '/app/whats-new', page: true });
    await settle();

    expect(wrapper.text()).toContain('Version 2.1.0');
    expect(wrapper.text()).toContain('Version 1.4.0');
    expect(wrapper.find('strong').text()).toBe('dark mode');
    expect(wrapper.text()).toContain('Faster sync');
  });

  it('lists client releases before server releases', async () => {
    reply('get', 'new', releases);
    const { wrapper } = await mountWithApp(WhatsNew, { route: '/app/whats-new', page: true });
    await settle();

    const text = wrapper.text();
    expect(text.indexOf('2.1.0')).toBeLessThan(text.indexOf('1.4.0'));
  });

  it('shows the cache hint and the feedback link when there are no releases', async () => {
    reply('get', 'new', []);
    const { wrapper } = await mountWithApp(WhatsNew, { route: '/app/whats-new', page: true });
    await settle();

    expect(wrapper.text()).toContain('clear your browser cache');
    expect(wrapper.text()).not.toContain('Version');
    expect(wrapper.find('a[href="#/app/contact"]').text()).toBe('Email us');
  });

  it('still shows the static page when the release list cannot be loaded', async () => {
    networkError('get', 'new');
    let wrapper: { text: () => string; find: (s: string) => { exists: () => boolean } };
    await captureUnhandledRejections(async () => {
      ({ wrapper } = await mountWithApp(WhatsNew, { route: '/app/whats-new', page: true }));
      await settle();
    });

    expect(wrapper.text()).toContain('clear your browser cache');
    expect(wrapper.find('a[href="#/app/contact"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('Version');
  });

  // Ticket: BAL-19
  it.fails('reports that the release list could not be loaded', async () => {
    // KNOWN DEFECT: onMounted in WhatsNew.vue awaits api.get with no try/catch.
    // A failed request is an unhandled rejection and the user is told nothing.
    networkError('get', 'new');
    let wrapper: { text: () => string };
    const unhandled = await captureUnhandledRejections(async () => {
      ({ wrapper } = await mountWithApp(WhatsNew, { route: '/app/whats-new', page: true }));
      await settle();
    });

    expect(unhandled).toEqual([]);
    expect(wrapper.text()).toMatch(/could not|try again|error/i);
  });
});
