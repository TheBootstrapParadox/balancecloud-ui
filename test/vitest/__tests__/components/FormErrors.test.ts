import { mountWithApp, useApp } from '../../helpers/mount';
import { describe, it, expect } from 'vitest';
import FormErrors from 'src/components/FormErrors.vue';

useApp();

describe('FormErrors', () => {
  it('shows every error message, in the order given', async () => {
    const { wrapper } = await mountWithApp(FormErrors, { props: { errors: ['Name is required', 'Amount must be a number'] } });
    const text = wrapper.text();
    expect(text).toContain('Name is required');
    expect(text.indexOf('Name is required')).toBeLessThan(text.indexOf('Amount must be a number'));
  });

  it('renders nothing when there are no errors', async () => {
    const { wrapper } = await mountWithApp(FormErrors, { props: { errors: [] } });
    expect(wrapper.text()).toBe('');
  });

  it('defaults to no errors when none are passed', async () => {
    const { wrapper } = await mountWithApp(FormErrors);
    expect(wrapper.text()).toBe('');
  });

  it('shows the same message again when it is repeated', async () => {
    const { wrapper } = await mountWithApp(FormErrors, { props: { errors: ['Try again', 'Try again'] } });
    expect(wrapper.text().split('Try again').length - 1).toBe(2);
  });

  it('updates when errors change after mounting', async () => {
    const { wrapper } = await mountWithApp(FormErrors, { props: { errors: ['First'] } });
    await wrapper.setProps({ errors: ['Second'] });
    expect(wrapper.text()).toContain('Second');
    expect(wrapper.text()).not.toContain('First');
  });
});
