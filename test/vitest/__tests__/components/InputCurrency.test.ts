import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputCurrency from 'src/components/InputCurrency.vue';
import { useSettingsStore } from 'src/stores/settingsStore';

useApp();

const withCurrency = () => {
  useSettingsStore().settings.currency = '£';
};

describe('InputCurrency', () => {
  it('shows the account currency symbol before the amount', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 0, placeholder: 'Amount' }, setup: withCurrency });
    expect(wrapper.text()).toContain('£');
  });

  it('labels the field with the placeholder and shows the amount with cents', async () => {
    await mountWithApp(InputCurrency, { props: { modelValue: 12.5, placeholder: 'Amount' }, setup: withCurrency });
    expect(ui.getByLabel('Amount').value).toBe('12.50');
  });

  it('emits the amount as a number when digits are typed', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 0, placeholder: 'Amount' }, setup: withCurrency });
    await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '1234');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12.34]);
  });

  it('does not accept a negative amount', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 0, placeholder: 'Amount' }, setup: withCurrency });
    await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '-5');
    const emitted = wrapper.emitted('update:modelValue') ?? [];
    expect(emitted.every(([value]) => (value as number) >= 0)).toBe(true);
  });

  // KNOWN DEFECT: disabled is passed to q-field as readonly, but the money input inside it
  // is not readonly, so a disabled amount still accepts typing and emits the new value.
  // Ticket: BAL-26
  it.fails('KNOWN DEFECT: does not accept typing when disabled', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 3, placeholder: 'Amount', disabled: true }, setup: withCurrency });
    await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '500');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toBeUndefined();
  });
});
