import { mountWithApp, useApp, reply, networkError, server } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import { http } from 'msw';
import { BASE } from '../../helpers/server';
import ContactUs from 'src/views/ContactUs.vue';
import { useUserStore } from 'src/stores/userStore';
import {
  alertTexts, bodyText, button, clickButton, expectMessage, openMenuOptions, openSelect,
  pickOption, resizeTo, runToolbarAction, sent, settle, typeInto, waitFor
} from '../../helpers/ui-accounts';

useApp();

const CONTACT = `${BASE}/contact-us`;

async function mountContact(options: { viewport?: 'phone' | 'desktop'; user?: Record<string, string> } = {}) {
  if (options.viewport) await resizeTo(options.viewport);
  return mountWithApp(ContactUs, {
    route: '/contact',
    page: true,
    viewport: options.viewport,
    setup: () => {
      if (options.user) useUserStore().user = options.user as never;
    }
  });
}

/** Fill every field of a valid message. */
async function fillMessage(wrapper: { element: Element }, subject = 'General Feedback') {
  await typeInto(wrapper, 'contact-name', 'Pat Lee');
  await typeInto(wrapper, 'contact-email', 'pat@example.com');
  await openSelect(wrapper as never, 'contact-subject');
  await pickOption(subject);
  await typeInto(wrapper, 'contact-message', 'Thanks for the app.');
}

describe('ContactUs', () => {
  it('shows the name, email, subject and message fields with Send and Cancel', async () => {
    const { wrapper } = await mountContact();
    expect(wrapper.element.querySelector('[data-testid="contact-name"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="contact-email"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="contact-subject"]')).not.toBeNull();
    expect(wrapper.element.querySelector('[data-testid="contact-message"]')).not.toBeNull();
    expect(button(wrapper.element, 'Send')).not.toBeNull();
    expect(button(wrapper.element, 'Cancel')).not.toBeNull();
  });

  it('offers the three subjects', async () => {
    const { wrapper } = await mountContact();
    await openSelect(wrapper as never, 'contact-subject');
    expect(openMenuOptions()).toEqual(['General Feedback', 'Feature Request', 'Bug Report']);
  });

  it('fills name and email from the signed-in user and makes those fields read-only', async () => {
    const { wrapper } = await mountContact({ user: { name: 'Pat Lee', email: 'pat@example.com' } });
    const name = wrapper.element.querySelector<HTMLInputElement>('[data-testid="contact-name"]');
    const email = wrapper.element.querySelector<HTMLInputElement>('[data-testid="contact-email"]');
    expect(name.value).toBe('Pat Lee');
    expect(email.value).toBe('pat@example.com');
    expect(name.readOnly).toBe(true);
    expect(email.readOnly).toBe(true);
  });

  it('leaves name and email editable for a guest', async () => {
    const { wrapper } = await mountContact();
    const name = wrapper.element.querySelector<HTMLInputElement>('[data-testid="contact-name"]');
    expect(name.readOnly).toBe(false);
  });

  it('explains how to report a bug only for the Bug Report subject', async () => {
    const { wrapper } = await mountContact();
    expect(wrapper.element.querySelector('[data-testid="bug-instructions"]')).toBeNull();
    await openSelect(wrapper as never, 'contact-subject');
    await pickOption('Bug Report');
    expect(wrapper.element.querySelector('[data-testid="bug-instructions"]')).not.toBeNull();
    expect(bodyText()).toContain('How to reproduce the bug');
    await openSelect(wrapper as never, 'contact-subject');
    await pickOption('Feature Request');
    expect(wrapper.element.querySelector('[data-testid="bug-instructions"]')).toBeNull();
  });

  it('sends the message with the app details and returns to the previous page', async () => {
    reply('post', CONTACT, { ok: true });
    const { wrapper, router } = await mountContact({ viewport: 'desktop' });
    await router.push('/signin');
    await router.push('/contact');
    await fillMessage(wrapper, 'Feature Request');
    await clickButton(wrapper, 'Send');
    await settle(5);

    expect(sent('post', '/contact-us')[0].body).toMatchObject({
      name: 'Pat Lee',
      email: 'pat@example.com',
      subject: 'Feature Request',
      message: 'Thanks for the app.',
      meta: { app: { packageName: 'BalanceCloud', version: { versionCode: 'PWA-Web' } } }
    });
    await expectMessage('Message sent successfully.');
    expect(router.currentRoute.value.path).toBe('/signin');
  });

  it.each([
    ['no name', { name: '' }],
    ['no email', { email: '' }],
    ['no message', { message: '' }]
  ])('does not send and asks for every field when there is %s', async (_label, missing) => {
    const { wrapper } = await mountContact();
    const values = {
      name: 'Pat Lee', email: 'pat@example.com', message: 'Hello', ...missing
    };
    await typeInto(wrapper, 'contact-name', values.name);
    await typeInto(wrapper, 'contact-email', values.email);
    await openSelect(wrapper as never, 'contact-subject');
    await pickOption('General Feedback');
    await typeInto(wrapper, 'contact-message', values.message);
    await clickButton(wrapper, 'Send');
    await expectMessage('Please fill out all fields.');
    expect(sent('post', '/contact-us')).toHaveLength(0);
  });

  it('does not send when no subject is chosen', async () => {
    const { wrapper } = await mountContact();
    await typeInto(wrapper, 'contact-name', 'Pat Lee');
    await typeInto(wrapper, 'contact-email', 'pat@example.com');
    await typeInto(wrapper, 'contact-message', 'Hello');
    await clickButton(wrapper, 'Send');
    await expectMessage('Please fill out all fields.');
    expect(sent('post', '/contact-us')).toHaveLength(0);
  });

  it('keeps what the user typed when the send fails', async () => {
    reply('post', CONTACT, { message: 'Server busy' }, 503);
    const { wrapper } = await mountContact();
    await fillMessage(wrapper);
    await clickButton(wrapper, 'Send');
    await settle(5);
    expect(wrapper.element.querySelector<HTMLInputElement>('[data-testid="contact-message"]').value)
      .toBe('Thanks for the app.');
    expect(bodyText()).not.toContain('Message sent successfully.');
  });

  it('sends only once while a send is in flight', async () => {
    server.use(http.post(CONTACT, () => new Promise(() => {})));
    const { wrapper } = await mountContact();
    await fillMessage(wrapper);
    await clickButton(wrapper, 'Send');
    await clickButton(wrapper, 'Send');
    await settle();
    expect(sent('post', '/contact-us')).toHaveLength(1);
  });

  it('goes back on Cancel', async () => {
    const { wrapper, router } = await mountContact();
    await router.push('/signin');
    await router.push('/contact');
    await clickButton(wrapper, 'Cancel');
    await settle();
    expect(router.currentRoute.value.path).toBe('/signin');
  });

  it('sends from the toolbar on a phone, where the in-page buttons are hidden', async () => {
    reply('post', CONTACT, { ok: true });
    const { wrapper } = await mountContact({ viewport: 'phone' });
    expect(button(wrapper.element, 'Send')).toBeNull();
    await fillMessage(wrapper, 'Bug Report');
    await runToolbarAction('Send');
    expect(sent('post', '/contact-us')[0].body).toMatchObject({ subject: 'Bug Report' });
    await expectMessage('Message sent successfully.');
  });

  // KNOWN DEFECT: messages.apiError is given the AxiosError itself, which has no status or
  // statusText, so the user is shown "An error has occurred during the request: undefined".
  // Ticket: BAL-18
  it.fails('KNOWN DEFECT: a failed send shows a readable message, not "undefined"', async () => {
    reply('post', CONTACT, { message: 'Server busy' }, 503);
    const { wrapper } = await mountContact();
    await fillMessage(wrapper);
    await clickButton(wrapper, 'Send');
    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('no message shown');
      if (alertTexts().join(' ').includes('undefined')) throw new Error('message says undefined');
    });
  });

  // KNOWN DEFECT: same handler; with no response the message is again "...: undefined".
  // Ticket: BAL-18
  it.fails('KNOWN DEFECT: a dropped connection while sending shows a readable message', async () => {
    networkError('post', CONTACT);
    const { wrapper } = await mountContact();
    await fillMessage(wrapper);
    await clickButton(wrapper, 'Send');
    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('no message shown');
      if (alertTexts().join(' ').includes('undefined')) throw new Error('message says undefined');
    });
  });
});

