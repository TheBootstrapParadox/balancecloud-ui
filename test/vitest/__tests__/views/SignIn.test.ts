import { mountWithApp, useApp, reply, networkError, server } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { http } from 'msw';
import { HOST } from '../../helpers/server';
import SignIn from 'src/views/SignIn.vue';
import { useAuthStore } from 'src/stores/authStore';
import { db } from 'src/services/localDb';
import {
  button, clickButton, expectMessage, typeInto, oauthReply, sent, settle, togglePasswordVisibility
} from '../../helpers/ui-accounts';

useApp();

const TOKEN = `${HOST}/oauth/token`;

/** Replies the app needs after a successful sign-in. */
function signedInReplies(defaultAccount = '') {
  reply('post', TOKEN, oauthReply());
  reply('get', 'me', { id: 'user-1', name: 'Pat', email: 'pat@example.com' });
  reply('get', 'settings', { defaultAccount, currency: '$' });
  reply('get', 'accounts', []);
  reply('get', 'transaction-names', []);
}

async function mountSignIn() {
  return mountWithApp(SignIn, { route: '/signin' });
}

describe('SignIn', () => {
  it('shows the username, password, sign in and sign up actions', async () => {
    const { wrapper } = await mountSignIn();
    expect(wrapper.element.querySelector('[data-testid="username"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="password"]')).not.toBeNull();
    expect(button(wrapper.element, 'Sign in')).not.toBeNull();
    expect(button(wrapper.element, 'Forgot password?')).not.toBeNull();
    await expectMessage('Not signed up yet?');
    expect(button(wrapper.element, 'Sign up now for free')).not.toBeNull();
  });

  it('signs in with the typed credentials and opens the accounts list', async () => {
    signedInReplies();
    const { wrapper, router } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'correct horse');
    await clickButton(wrapper, 'Sign in');
    // The sign-in also checks the cache owner in IndexedDB, which takes a few more steps.
    await settle(12);

    const [token] = sent('post', '/oauth/token');
    expect(token.body).toMatchObject({
      grant_type: 'password', username: 'pat', password: 'correct horse'
    });
    expect(router.currentRoute.value.path).toBe('/app/accounts');
    expect(await db.keyValue.get('refreshToken')).toMatchObject({ value: 'refresh-1' });
  });

  it('opens the default account when the user has one set', async () => {
    signedInReplies('acc-9');
    reply('get', 'accounts/acc-9', { id: 'acc-9' });
    const { wrapper, router } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'pw');
    await clickButton(wrapper, 'Sign in');
    // The sign-in also checks the cache owner in IndexedDB, which takes a few more steps.
    await settle(12);
    expect(router.currentRoute.value.path).toBe('/app/accounts/acc-9');
  });

  it('tells the user the credentials are wrong and saves nothing', async () => {
    // The OAuth token endpoint reports bad credentials as invalid_grant.
    reply('post', TOKEN, { error: 'invalid_grant' }, 400);
    const { wrapper, router } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'wrong');
    await clickButton(wrapper, 'Sign in');
    await settle(5);

    await expectMessage('Your username and/or password is incorrect.');
    expect(router.currentRoute.value.path).toBe('/signin');
    expect(await db.keyValue.get('accessToken')).toBeUndefined();
    expect(button(wrapper.element, 'Sign in')?.hasAttribute('disabled')).toBe(false);
  });

  // A 401 from the token endpoint used to be swallowed by the API response interceptor,
  // so sign-in showed "An unexpected error has occurred". Fixed with BAL-8 (the token
  // endpoint's 401 now rejects); this part of BAL-22 is covered here.
  it('a 401 from the token endpoint shows the wrong-password message', async () => {
    reply('post', TOKEN, { error: 'invalid_grant' }, 401);
    const { wrapper } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'wrong');
    await clickButton(wrapper, 'Sign in');
    await settle(5);
    await expectMessage('Your username and/or password is incorrect.');
    expect(await db.keyValue.get('accessToken')).toBeUndefined();
  });

  it('submitting with empty fields is rejected by the server, shows the message and saves nothing', async () => {
    reply('post', TOKEN, { error: 'invalid_grant' }, 400);
    const { wrapper } = await mountSignIn();
    await clickButton(wrapper, 'Sign in');
    await settle(5);
    await expectMessage('Your username and/or password is incorrect.');
    expect(await db.keyValue.get('refreshToken')).toBeUndefined();
  });

  // KNOWN DEFECT: requestOauthToken throws Error(serverMessage), but doLogin only shows
  // thrown strings, so any Error falls through to the generic message and the server's text is lost.
  // Ticket: BAL-22
  it('shows the server message when sign-in fails for another reason', async () => {
    reply('post', TOKEN, { message: 'Account locked for maintenance' }, 500);
    const { wrapper } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'pw');
    await clickButton(wrapper, 'Sign in');
    await settle(5);
    await expectMessage('Account locked for maintenance');
  });

  it('shows a generic error when the server cannot be reached', async () => {
    networkError('post', TOKEN);
    const { wrapper, router } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'pw');
    await clickButton(wrapper, 'Sign in');
    await settle(5);
    await expectMessage('An unexpected error has occurred. Please try again.');
    expect(router.currentRoute.value.path).toBe('/signin');
  });

  it('disables Sign in while the request is in flight', async () => {
    server.use(http.post(TOKEN, () => new Promise(() => {})));
    const { wrapper } = await mountSignIn();
    await typeInto(wrapper, 'username', 'pat');
    await typeInto(wrapper, 'password', 'pw');
    await clickButton(wrapper, 'Sign in');
    expect(button(wrapper.element, 'Sign in')?.hasAttribute('disabled')).toBe(true);
  });

  it('reveals and hides the typed password', async () => {
    const { wrapper } = await mountSignIn();
    const input = () => wrapper.element.querySelector<HTMLInputElement>('[data-testid="password"]');
    expect(input()?.type ?? input()?.getAttribute('type')).toBe('password');
    togglePasswordVisibility(wrapper.element);
    await settle();
    expect(input()?.getAttribute('type')).toBe('text');
    togglePasswordVisibility(wrapper.element);
    await settle();
    expect(input()?.getAttribute('type')).toBe('password');
  });

  it('goes to the forgot password view', async () => {
    const { wrapper, router } = await mountSignIn();
    await clickButton(wrapper, 'Forgot password?');
    expect(router.currentRoute.value.path).toBe('/forgotpassword');
  });

  it('goes to the sign up view', async () => {
    const { wrapper, router } = await mountSignIn();
    await clickButton(wrapper, 'Sign up now for free');
    expect(router.currentRoute.value.path).toBe('/signup');
  });

  it('links to the contact page for help', async () => {
    const { wrapper } = await mountSignIn();
    const link = Array.from(wrapper.element.querySelectorAll('a'))
      .find((a) => a.textContent.includes('Tap here to contact us'));
    expect(link?.getAttribute('href')).toBe('/contact');
  });

  it('leaves the sign in view when a signed-in user opens it', async () => {
    const { router } = await mountWithApp(SignIn, {
      route: '/signin',
      setup: () => { useAuthStore().accessToken = 'already-signed-in'; }
    });
    await settle();
    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });
});
