import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputPassword from 'src/components/InputPassword.vue';

useApp();

const toggle = () => document.querySelector<HTMLElement>('[data-testid="toggle-password-visibility"]') as HTMLElement;

describe('InputPassword', () => {
  it('hides the password and uses the default placeholder', async () => {
    await mountWithApp(InputPassword, { props: { modelValue: 'secret' } });
    const input = ui.getByLabel('Enter password') as HTMLInputElement;
    expect(input.type).toBe('password');
    expect(input.value).toBe('secret');
  });

  it('uses a custom placeholder', async () => {
    await mountWithApp(InputPassword, { props: { modelValue: '', placeholder: 'New password' } });
    expect(ui.getByLabel('New password')).toBeTruthy();
  });

  it('emits the password as the user types', async () => {
    const { wrapper } = await mountWithApp(InputPassword, { props: { modelValue: '' } });
    await ui.typeInto(ui.getByLabel('Enter password') as HTMLInputElement, 'hunter2');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['hunter2']);
  });

  it('asks the parent to toggle visibility when the eye icon is clicked', async () => {
    const { wrapper } = await mountWithApp(InputPassword, { props: { modelValue: '' } });
    await ui.clickEl(toggle());
    expect(wrapper.emitted('toggle-password')).toHaveLength(1);
  });

  it('shows the eye-off icon while the password is visible', async () => {
    await mountWithApp(InputPassword, { props: { modelValue: '', passwordVisibility: true } });
    expect(toggle().textContent?.trim()).toBe('visibility_off');
  });

  it('shows the eye icon while the password is hidden', async () => {
    await mountWithApp(InputPassword, { props: { modelValue: '', passwordVisibility: false } });
    expect(toggle().textContent?.trim()).toBe('visibility');
  });
});
