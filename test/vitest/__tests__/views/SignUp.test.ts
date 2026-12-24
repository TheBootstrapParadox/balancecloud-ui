import { mountWithApp, useApp, reply, networkError } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { HOST, BASE } from '../../helpers/server';
import SignUp from 'src/views/SignUp.vue';
import { useAuthStore } from 'src/stores/authStore';
import {
  absorbUnhandledRejections, alertTexts, bodyText, button, clickButton, expectMessage, oauthReply, sent, settle,
  togglePasswordVisibility, typeInto, waitFor
} from '../../helpers/ui-accounts';

useApp();

const REGISTER = `${BASE}/register`;

/** Replies for a successful sign-up: register, sign-in, then the app's first loads. */
function signedUpReplies() {
  reply('post', REGISTER, { id: 'user-1', username: 'pat' }, 201);
  reply('post', `${HOST}/oauth/token`, oauthReply());
  reply('get', 'me', { id: 'user-1', username: 'pat' });
  reply('get', 'accounts', []);
  reply('get', 'transaction-names', []);
}

async function fillForm(wrapper: { element: Element }, values: Partial<Record<'username' | 'password' | 'name' | 'email', string>>) {
  for (const [testid, value] of Object.entries(values)) {
    // eslint-disable-next-line no-await-in-loop
    await typeInto(wrapper, testid, value as string);
  }
}

async function mountSignUp(options: { route?: string; setup?: () => void } = {}) {
  return mountWithApp(SignUp, { route: options.route ?? '/signup', page: false, setup: options.setup });
}

describe('SignUp', () => {
  it('shows the account fields and the optional details', async () => {
    const { wrapper } = await mountSignUp();
    expect(wrapper.element.querySelector('[data-testid="username"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="password"]')).not.toBeNull();
    expect(bodyText()).toContain('Optional Information');
    expect(wrapper.element.querySelector('[data-testid="name"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="email"]')).not.toBeNull();
    expect(button(wrapper.element, 'Sign up')).not.toBeNull();
    expect(button(wrapper.element, 'Cancel')).not.toBeNull();
  });

  it('registers the typed details, signs the new user in and confirms', async () => {
    signedUpReplies();
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, {
      username: 'pat', password: 'long enough pw', name: 'Pat', email: 'pat@example.com'
    });
    await clickButton(wrapper, 'Sign up');
    await settle(5);

    const [register] = sent('post', '/register');
    expect(register.body).toEqual({
      username: 'pat', password: 'long enough pw', name: 'Pat', email: 'pat@example.com'
    });
    expect(sent('post', '/oauth/token')[0].body).toMatchObject({
      grant_type: 'password', username: 'pat', password: 'long enough pw'
    });
    await expectMessage('New User created. You may now log in.');
  });

  it('accepts sign-up without the optional name and email', async () => {
    signedUpReplies();
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    await clickButton(wrapper, 'Sign up');
    await settle(5);
    expect(sent('post', '/register')[0].body).toMatchObject({ username: 'pat', password: 'pw' });
    await expectMessage('New User created. You may now log in.');
  });

  it('shows the server message for a rejected username', async () => {
    reply('post', REGISTER, { message: 'Username is already taken', errors: { username: ['taken'] } }, 400);
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    await clickButton(wrapper, 'Sign up');
    await expectMessage('Username is already taken');
    expect(sent('post', '/oauth/token')).toHaveLength(0);
  });

  // KNOWN DEFECT: on a 400 without an `errors` field, doRegister shows response.message, which
  // does not exist (the message is at response.data.message), so the user sees "undefined" or nothing.
  // Ticket: BAL-22
  it.fails('KNOWN DEFECT: shows the server message for a 400 without an errors field', async () => {
    reply('post', REGISTER, { message: 'Username is already taken' }, 400);
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    await clickButton(wrapper, 'Sign up');
    await expectMessage('Username is already taken');
  });

  // KNOWN DEFECT: only status 400 is handled; any other failure is dropped silently.
  // Ticket: BAL-22
  it.fails('KNOWN DEFECT: a server error on sign-up tells the user something went wrong', async () => {
    reply('post', REGISTER, { message: 'Database unavailable' }, 500);
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    await clickButton(wrapper, 'Sign up');
    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('no message shown');
    });
  });

  // KNOWN DEFECT: with no response, the catch block reads response.status of undefined,
  // throws again and nothing is shown.
  // Ticket: BAL-22
  it.fails('KNOWN DEFECT: a dropped connection on sign-up tells the user something went wrong', async () => {
    absorbUnhandledRejections();
    networkError('post', REGISTER);
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    await clickButton(wrapper, 'Sign up');
    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('no message shown');
    });
  });

  // KNOWN DEFECT: the success path navigates to '/accounts', which is not a route (the accounts
  // list is /app/accounts), so a new user lands on the not-found catch-all.
  // Ticket: BAL-21
  it.fails('KNOWN DEFECT: a new user lands on the accounts list after sign-up', async () => {
    signedUpReplies();
    const { wrapper, router } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    await clickButton(wrapper, 'Sign up');
    await settle(5);
    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });

  // KNOWN DEFECT: an empty form is sent to the server; the view has no check and shows no message.
  // Ticket: BAL-23
  it.fails('KNOWN DEFECT: an empty sign-up form is not sent and the user is told what is missing', async () => {
    reply('post', REGISTER, { message: 'Username is required' }, 400);
    const { wrapper } = await mountSignUp();
    await clickButton(wrapper, 'Sign up');
    await settle(5);
    expect(sent('post', '/register')).toHaveLength(0);
    expect(alertTexts().length).toBeGreaterThan(0);
  });

  it('reveals the typed password as text and hides it again', async () => {
    const { wrapper } = await mountSignUp();
    await typeInto(wrapper, 'password', 'visible text');
    expect(bodyText()).not.toContain('visible text');
    togglePasswordVisibility(wrapper.element);
    await settle();
    expect(bodyText()).toContain('visible text');
    togglePasswordVisibility(wrapper.element);
    await settle();
    expect(bodyText()).not.toContain('visible text');
  });

  it('goes back to the previous page on Cancel', async () => {
    const { wrapper, router } = await mountSignUp({ route: '/signin' });
    await router.push('/signup');
    await clickButton(wrapper, 'Cancel');
    await settle();
    expect(router.currentRoute.value.path).toBe('/signin');
  });

  it('leaves the sign-up form for a user who is already signed in', async () => {
    const { router } = await mountSignUp({
      setup: () => { useAuthStore().accessToken = 'already-signed-in'; }
    });
    await settle();
    expect(router.currentRoute.value.path).not.toBe('/signup');
  });

  // KNOWN DEFECT: the signed-in redirect also targets '/accounts' instead of '/app/accounts'.
  // Ticket: BAL-21
  it.fails('KNOWN DEFECT: a signed-in user who opens sign-up is sent to the accounts list', async () => {
    const { router } = await mountSignUp({
      setup: () => { useAuthStore().accessToken = 'already-signed-in'; }
    });
    await settle();
    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });

  it('submits when Enter is pressed in the password field', async () => {
    signedUpReplies();
    const { wrapper } = await mountSignUp();
    await fillForm(wrapper, { username: 'pat', password: 'pw' });
    const password = wrapper.element.querySelector<HTMLInputElement>('[data-testid="password"]');
    password.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
    await settle(5);
    expect(sent('post', '/register')).toHaveLength(1);
  });
});
