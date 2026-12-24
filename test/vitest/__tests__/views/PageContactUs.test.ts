import { mountWithApp, useApp, reply } from '../../helpers/mount';
import { describe, it, expect, vi } from 'vitest';
import PageContactUs from 'src/views/PageContactUs.vue';
import { BASE } from '../../helpers/server';
import {
  bodyText, button, clickButton, expectMessage, openSelect, pickOption, resizeTo, sent, settle,
  typeInto
} from '../../helpers/ui-accounts';

useApp();

const CONTACT = `${BASE}/contact-us`;

describe('PageContactUs', () => {
  it('shows the Contact Us heading, the help line and the form', async () => {
    const { wrapper } = await mountWithApp(PageContactUs, { route: '/contact' });
    expect(bodyText()).toContain('Contact Us');
    expect(bodyText()).toContain('Have any thoughts or need help? Let us know!');
    expect(wrapper.element.querySelector('[data-testid="contact-message"]')).not.toBeNull();
  });

  it('keeps Send and Cancel on the page on a phone', async () => {
    await resizeTo('phone');
    const { wrapper } = await mountWithApp(PageContactUs, { route: '/contact', viewport: 'phone' });
    expect(button(wrapper.element, 'Send')).not.toBeNull();
    expect(button(wrapper.element, 'Cancel')).not.toBeNull();
  });

  it('sends a complete message from the page', async () => {
    reply('post', CONTACT, { ok: true });
    const { wrapper } = await mountWithApp(PageContactUs, { route: '/contact' });
    await typeInto(wrapper, 'contact-name', 'Pat Lee');
    await typeInto(wrapper, 'contact-email', 'pat@example.com');
    await openSelect(wrapper as never, 'contact-subject');
    await pickOption('General Feedback');
    await typeInto(wrapper, 'contact-message', 'Nice work.');
    await clickButton(wrapper, 'Send');
    await settle(5);
    expect(sent('post', '/contact-us')[0].body).toMatchObject({ subject: 'General Feedback', message: 'Nice work.' });
    await expectMessage('Message sent successfully.');
  });

  it('reports missing fields instead of sending', async () => {
    const { wrapper } = await mountWithApp(PageContactUs, { route: '/contact' });
    await clickButton(wrapper, 'Send');
    await expectMessage('Please fill out all fields.');
    expect(sent('post', '/contact-us')).toHaveLength(0);
  });
});
