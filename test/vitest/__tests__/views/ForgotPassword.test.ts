import { mountWithApp, useApp, reply, networkError } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { BASE } from '../../helpers/server';
import ForgotPassword from 'src/views/ForgotPassword.vue';
import {
  alertTexts, bodyText, clickButton, expectMessage, sent, settle, typeInto
} from '../../helpers/ui-accounts';

useApp();

const FORGOT = `${BASE}/forgotpassword`;

async function mountForgot(route = '/forgotpassword') {
  return mountWithApp(ForgotPassword, { route, page: true });
}

/** Switch the toggle to the username field. */
async function askByUsername(wrapper: { element: Element }) {
  const toggle = wrapper.element.querySelector<HTMLElement>('[data-testid="email-or-username"]');
  if (!toggle) throw new Error('No toggle');
  toggle.click();
  await settle();
}

describe('ForgotPassword', () => {
  it('asks for the email address by default', async () => {
    const { wrapper } = await mountForgot();
    expect(bodyText()).toContain('Do we have your email address?');
    expect(wrapper.element.querySelector('[data-testid="email"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="username"]')).toBeNull();
    expect(bodyText()).toContain('If you do not know if we have your email, switch the toggle above and provide your username.');
  });

  it('switches to the username field and its help text', async () => {
    const { wrapper } = await mountForgot();
    await askByUsername(wrapper);
    expect(wrapper.element.querySelector('[data-testid="username"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="email"]')).toBeNull();
    expect(bodyText()).toContain('If you forgot your username, switch the toggle above and provide your email address.');
  });

  it('sends the email address and tells the user the server message', async () => {
    reply('post', FORGOT, { message: 'If that account exists, an email is on its way.' });
    const { wrapper } = await mountForgot();
    await typeInto(wrapper, 'email', 'pat@example.com');
    await clickButton(wrapper, 'Submit');
    await settle(5);
    expect(sent('post', '/forgotpassword')[0].body).toMatchObject({ email: 'pat@example.com' });
    await expectMessage('If that account exists, an email is on its way.');
  });

  it('sends the username when the user asks by username', async () => {
    reply('post', FORGOT, { message: 'Check your email.' });
    const { wrapper } = await mountForgot();
    await askByUsername(wrapper);
    await typeInto(wrapper, 'username', 'pat');
    await clickButton(wrapper, 'Submit');
    await settle(5);
    expect(sent('post', '/forgotpassword')[0].body).toMatchObject({ username: 'pat' });
  });

  it('clears the email when switching to username, so only one value is sent', async () => {
    reply('post', FORGOT, { message: 'Check your email.' });
    const { wrapper } = await mountForgot();
    await typeInto(wrapper, 'email', 'pat@example.com');
    await askByUsername(wrapper);
    await typeInto(wrapper, 'username', 'pat');
    await clickButton(wrapper, 'Submit');
    await settle(5);
    expect(sent('post', '/forgotpassword')[0].body).toMatchObject({ username: 'pat', email: null });
  });

  it('shows the not-found message when no account matches', async () => {
    reply('post', FORGOT, { message: 'No account matches that email.' }, 404);
    const { wrapper } = await mountForgot();
    await typeInto(wrapper, 'email', 'nobody@example.com');
    await clickButton(wrapper, 'Submit');
    await expectMessage('No account matches that email.');
  });

  it('shows the error text for other server failures', async () => {
    reply('post', FORGOT, { error: 'Mail service is down' }, 500);
    const { wrapper } = await mountForgot();
    await typeInto(wrapper, 'email', 'pat@example.com');
    await clickButton(wrapper, 'Submit');
    await expectMessage('Mail service is down');
  });

  it('tells the user to try again later when the server cannot be reached', async () => {
    networkError('post', FORGOT);
    const { wrapper } = await mountForgot();
    await typeInto(wrapper, 'email', 'pat@example.com');
    await clickButton(wrapper, 'Submit');
    await expectMessage('An unexpected error has occurred. Please try again later.');
  });

  // KNOWN DEFECT: the form has no check, so an empty submit is posted with null values and no
  // message tells the user what is missing.
  // Ticket: BAL-23
  it.fails('KNOWN DEFECT: an empty request is not sent and the user is told an email or username is needed', async () => {
    reply('post', FORGOT, { message: 'Email is required' }, 400);
    const { wrapper } = await mountForgot();
    await clickButton(wrapper, 'Submit');
    await settle(5);
    expect(sent('post', '/forgotpassword')).toHaveLength(0);
    expect(alertTexts().length).toBeGreaterThan(0);
  });

  it('goes back when the request succeeds', async () => {
    reply('post', FORGOT, { message: 'Check your email.' });
    const { wrapper, router } = await mountForgot('/signin');
    await router.push('/forgotpassword');
    await typeInto(wrapper, 'email', 'pat@example.com');
    await clickButton(wrapper, 'Submit');
    await settle(5);
    expect(router.currentRoute.value.path).toBe('/signin');
  });

  it('keeps the page open when the request fails', async () => {
    reply('post', FORGOT, { error: 'Mail service is down' }, 500);
    const { wrapper, router } = await mountForgot('/forgotpassword');
    await typeInto(wrapper, 'email', 'pat@example.com');
    await clickButton(wrapper, 'Submit');
    await expectMessage('Mail service is down');
    expect(router.currentRoute.value.path).toBe('/forgotpassword');
    expect(wrapper.element.querySelector('[data-testid="email"]')).not.toBeNull();
  });

  it('links to the contact page for help', async () => {
    const { wrapper } = await mountForgot();
    const link = Array.from(wrapper.element.querySelectorAll('a'))
      .find((a) => a.textContent.includes('Tap here to contact us'));
    expect(link?.getAttribute('href')).toBe('/contact');
  });
});
