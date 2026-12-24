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

  // BAL-42: an amount entered in one step is saved as typing the same digits would save it.
  describe('entering an amount', () => {
    const mountAt = (modelValue: number) =>
      mountWithApp(InputCurrency, { props: { modelValue, placeholder: 'Amount' }, setup: withCurrency });

    // Types one key at a time, as a keyboard does: each keystroke appends to what the field shows.
    const typeKeys = async (el: HTMLInputElement, keys: string[]) => {
      for (const key of keys) {
        await ui.typeInto(el, el.value + key);
      }
    };

    it('saves a whole number pasted into an empty field the same as typing its digits', async () => {
      const { wrapper } = await mountAt(0);
      await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '2500');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([25]);
    });

    it('saves a pasted amount with cents as typed', async () => {
      const { wrapper } = await mountAt(0);
      await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '12.50');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12.5]);
    });

    it('saves digits typed one at a time with the last two digits as cents', async () => {
      const { wrapper } = await mountAt(0);
      await typeKeys(ui.getByLabel('Amount') as HTMLInputElement, ['2', '5', '0', '0']);
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([25]);
    });

    it('saves a decimal typed one key at a time', async () => {
      const { wrapper } = await mountAt(0);
      await typeKeys(ui.getByLabel('Amount') as HTMLInputElement, ['1', '2', '.', '5', '0']);
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12.5]);
    });

    it('saves an emptied field as zero', async () => {
      const { wrapper } = await mountAt(12.5);
      await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0]);
    });

    it('never saves a negative amount when a minus sign is pasted', async () => {
      const { wrapper } = await mountAt(12.5);
      await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '-12.5');
      const emitted = wrapper.emitted('update:modelValue') ?? [];
      expect(emitted.every(([value]) => (value as number) >= 0)).toBe(true);
    });
  });

  // BAL-43: a value the parent sets after mounting is shown, and is not sent back as a user change.
  it('shows an amount the parent sets after mounting', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 3, placeholder: 'Amount' }, setup: withCurrency });
    await wrapper.setProps({ modelValue: 42.5 });
    expect(ui.getByLabel('Amount').value).toBe('42.50');
  });

  it('does not emit an update for an amount the parent set', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 3, placeholder: 'Amount' }, setup: withCurrency });
    await wrapper.setProps({ modelValue: 42.5 });
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  // KNOWN DEFECT: disabled is passed to q-field as readonly, but the money input inside it
  // is not readonly, so a disabled amount still accepts typing and emits the new value.
  // Ticket: BAL-26
  it('does not accept typing when disabled', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 3, placeholder: 'Amount', disabled: true }, setup: withCurrency });
    await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '500');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toBeUndefined();
  });
});
