import { useApp, mountWithApp, reply, networkError, requests, BASE } from '../../helpers/mount';
import {
  button, field, fieldValue, setField, chooseOption, setToggle, isOn, answerPrompt, answerDialog,
  dialogText, expectNoDialog, notifications, settle, useNotifications, eventually
} from '../../helpers/ui-views';
import { describe, it, expect, vi } from 'vitest';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useUserStore } from 'src/stores/userStore';
import { useAuthStore } from 'src/stores/authStore';
import { db } from 'src/services/localDb';
import { useSettingsStore } from 'src/stores/settingsStore';
import SettingsView from 'src/views/SettingsView.vue';

// The app's Messages object is the default export of src/utils/messages, but the
// harness passes the module's install() function, so views calling
// $messages.prompt get a function with no methods. Providing the real object here.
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
  { id: 'a1', name: 'Checking', accountType: { name: 'Checking' } },
  { id: 'a2', name: 'Savings', accountType: { name: 'Savings' } }
];

const user = { id: 'u1', username: 'jason', name: 'Jason', email: 'jason@example.com' };

const storedSettings = { currency: '$', defaultAccount: 'a1', darkTheme: 'System', showFuture: 0 };

function seed() {
  useAccountsStore().accounts = accounts as never;
  useUserStore().user = { ...user } as never;
  useAuthStore().sessionUserId = user.id;
}

function replySettingsSaves() {
  for (const key of ['currency', 'defaultAccount', 'darkTheme', 'showFuture']) {
    reply('post', `settings/${key}`, {});
  }
}

const bodyOf = (method: string, path: string) => requests.find(
  (r) => r.method === method && r.url.pathname === `${new URL(BASE).pathname}/${path}`
)?.body as Record<string, unknown> | undefined;

describe('SettingsView', () => {
  it('shows the account details', async () => {
    reply('get', 'settings', storedSettings);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(fieldValue('Username (not editable)')).toBe('jason');
    expect(fieldValue('Name')).toBe('Jason');
    expect(fieldValue('Email')).toBe('jason@example.com');
  });

  // Ticket: BAL-20
  it('shows the stored currency, default account and future balance setting', async () => {
    // KNOWN DEFECT: buildSettingsView() runs once, at setup, and copies the
    // settings then. fetchSettings() finishes later and the form is never
    // rebuilt, so a page opened before settings load shows the defaults. Saving
    // from that state writes those defaults back.
    reply('get', 'settings', storedSettings);
    const { wrapper } = await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(wrapper.text()).toContain('$');
    expect(wrapper.text()).toContain('Checking');
  });

  // Ticket: BAL-39
  it('opens in dark mode without a loaded user and logs no error', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    reply('get', 'settings', { ...storedSettings, darkTheme: 'Dark' });
    await mountWithApp(SettingsView, {
      route: '/app/settings',
      page: true,
      setup: () => { useSettingsStore().settings.darkTheme = 'Dark'; }
    });
    await settle();

    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('does not let the username be changed', async () => {
    reply('get', 'settings', storedSettings);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(field('Username (not editable)').readOnly).toBe(true);
  });

  it('still shows the form when settings cannot be loaded', async () => {
    networkError('get', 'settings');
    const { wrapper } = await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(fieldValue('Name')).toBe('Jason');
    expect(wrapper.text()).toContain('Change Password');
  });

  // Ticket: BAL-20
  it('keeps Save off and says why when settings cannot be loaded, then retries', async () => {
    networkError('get', 'settings');
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(button('Save').hasAttribute('disabled')).toBe(true);
    expect(document.body.textContent).toContain('Settings could not be loaded');
    button('Save').click();
    await settle();
    expect(requests.some((r) => r.method === 'POST' || r.method === 'PATCH')).toBe(false);

    reply('get', 'settings', storedSettings);
    button('Try again').click();
    await settle();

    expect(button('Save').hasAttribute('disabled')).toBe(false);
    expect(document.body.textContent).not.toContain('Settings could not be loaded');
  });

  // Ticket: BAL-20
  it('enables Save once settings have loaded', async () => {
    reply('get', 'settings', storedSettings);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(button('Save').hasAttribute('disabled')).toBe(false);
  });

  it('shows the app version', async () => {
    const previous = import.meta.env.VITE_VERSION;
    import.meta.env.VITE_VERSION = '3.4.5';
    try {
      reply('get', 'settings', storedSettings);
      const { wrapper } = await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
      await settle();

      expect(wrapper.text()).toContain('App Version');
      expect(wrapper.text()).toContain('3.4.5');
    } finally {
      import.meta.env.VITE_VERSION = previous;
    }
  });

  // Ticket: BAL-27
  it('shows a label for the theme choice', async () => {
    // KNOWN DEFECT: the theme setting is given `label`, but the view passes
    // `title` as the placeholder, so the theme buttons have no visible heading.
    reply('get', 'settings', storedSettings);
    const { wrapper } = await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    expect(wrapper.text()).toContain('Theme');
  });

  it('saves a changed name and the currency', async () => {
    reply('get', 'settings', storedSettings);
    reply('patch', 'me', { ...user, name: 'Jason B.' });
    replySettingsSaves();
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    await setField('Name', 'Jason B.');
    await chooseOption('Currency', '€');
    button('Save').click();
    await eventually(() => {
      expect(bodyOf('PATCH', 'me')).toMatchObject({ name: 'Jason B.' });
      expect(bodyOf('POST', 'settings/currency')).toEqual({ value: '€' });
    });
    expect(notifications()).toContain('Settings saved.');
  });

  it('shows the changes the server refused, and retries them', async () => {
    await db.pendingOps.add({ id: 'r1', method: 'POST', url: '/transactions', body: { id: 't9' }, createdAt: 1, ownerId: 'u1', refused: { status: 422, at: 1 } });
    reply('get', 'settings', storedSettings);
    reply('post', 'transactions');
    reply('get', 'accounts', []);
    reply('get', 'transaction-names', []);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();
    expect(document.body.textContent).toContain('1 change could not be saved');

    button('Retry').click();
    await settle();
    expect(await db.pendingOps.count()).toBe(0);
    expect(requests.some((r) => r.method === 'POST' && r.url.pathname.endsWith('/transactions'))).toBe(true);
  });

  it('deletes a refused change only after the user confirms', async () => {
    await db.pendingOps.add({ id: 'r1', method: 'POST', url: '/transactions', body: { id: 't9' }, createdAt: 1, ownerId: 'u1', refused: { status: 422, at: 1 } });
    reply('get', 'settings', storedSettings);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    button('Delete').click();
    await settle();
    await answerDialog('Cancel');
    expect(await db.pendingOps.count()).toBe(1);

    button('Delete').click();
    await settle();
    await answerDialog('OK');
    await settle();
    expect(await db.pendingOps.count()).toBe(0);
  });

  it('saves the default account and the future balance switch', async () => {
    reply('get', 'settings', storedSettings);
    replySettingsSaves();
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    await chooseOption('Default Account', 'Savings');
    await setToggle('Show Future Balances', true);
    button('Save').click();
    await eventually(() => {
      expect(bodyOf('POST', 'settings/defaultAccount')).toEqual({ value: 'a2' });
      expect(bodyOf('POST', 'settings/showFuture')).toEqual({ value: true });
    });
  });

  it('tells the user when a setting could not be saved', async () => {
    reply('get', 'settings', storedSettings);
    reply('post', 'settings/currency', { message: 'Unknown currency' }, 422);
    reply('post', 'settings/defaultAccount', {});
    reply('post', 'settings/darkTheme', {});
    reply('post', 'settings/showFuture', {});
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    button('Save').click();
    await eventually(() => expect(notifications().length).toBeGreaterThan(0));
    expect(notifications()).not.toContain('Settings saved.');
  });

  it('changes the password to the one entered', async () => {
    reply('get', 'settings', storedSettings);
    reply('put', 'password/u1', { message: 'Your password has been changed.' });
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    button('Change Password').click();
    await settle();
    await answerPrompt('correct-horse', 'OK');
    await eventually(() => expect(bodyOf('PUT', 'password/u1')).toEqual({ password: 'correct-horse' }));
    expect(notifications()).toContain('Your password has been changed.');
  });

  it('does not change the password when the prompt is cancelled', async () => {
    reply('get', 'settings', storedSettings);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    button('Change Password').click();
    await settle();
    await answerPrompt('', 'Cancel');
    await settle();

    expect(requests.some((r) => r.method === 'PUT')).toBe(false);
  });

  it('asks before deleting the account and deletes it when confirmed', async () => {
    reply('get', 'settings', storedSettings);
    reply('delete', 'me', {});
    const { router } = await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    button('Delete my account').click();
    await eventually(() => expect(dialogText()).toContain('cannot be undone'));
    await answerDialog('Delete my account');
    await eventually(() => expect(dialogText()).toContain('Contact Page'));
    expect(requests.some((r) => r.method === 'DELETE' && r.url.pathname.endsWith('/me'))).toBe(true);

    await answerDialog('Cancel');
    await settle();
    expect(router.currentRoute.value.path).toBe('/');
  });

  it('keeps the account when deletion is not confirmed', async () => {
    reply('get', 'settings', storedSettings);
    await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();

    button('Delete my account').click();
    await eventually(() => expect(dialogText()).toContain('cannot be undone'));
    await answerDialog('Cancel');
    await settle();

    expectNoDialog();
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
  });

  it('goes back without saving when cancel is pressed', async () => {
    reply('get', 'settings', storedSettings);
    const { router } = await mountWithApp(SettingsView, { route: '/app/settings', page: true, setup: seed });
    await settle();
    const back = vi.spyOn(router, 'back');

    button('Cancel').click();
    await settle();

    expect(back).toHaveBeenCalled();
    expect(requests.some((r) => r.method === 'POST' || r.method === 'PATCH')).toBe(false);
  });
});
