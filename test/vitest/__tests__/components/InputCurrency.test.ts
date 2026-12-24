import { mountWithApp, useApp, flushPromises } from '../../helpers/mount';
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

  // BAL-45: a pasted amount is saved as the field shows it. Digits without a point are cents;
  // a pasted amount with a point or comma is read as written; anything else leaves the value unchanged.
  describe('pasting an amount', () => {
    const mountAt = (modelValue: number) =>
      mountWithApp(InputCurrency, { props: { modelValue, placeholder: 'Amount' }, setup: withCurrency });

    // Mimics selecting all and pasting: a cancelable paste event that the component handles, then
    // the browser's own insert and input event for any paste the component did not cancel.
    const paste = async (el: HTMLInputElement, text: string) => {
      el.focus();
      el.setSelectionRange(0, el.value.length);
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
      el.dispatchEvent(event);
      if (!event.defaultPrevented) {
        el.value = text;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await flushPromises();
    };

    it('reads a pasted amount with a point as written', async () => {
      const { wrapper } = await mountAt(0);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '12.00');
      expect(ui.getByLabel('Amount').value).toBe('12.00');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12]);
    });

    it('reads a pasted amount with one decimal as written', async () => {
      const { wrapper } = await mountAt(0);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '12.5');
      expect(ui.getByLabel('Amount').value).toBe('12.50');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([12.5]);
    });

    it('reads a pasted amount with thousands separators as written', async () => {
      const { wrapper } = await mountAt(0);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '1,250.00');
      expect(ui.getByLabel('Amount').value).toBe('1,250.00');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1250]);
    });

    it('reads a pasted whole amount over an existing amount as written', async () => {
      const { wrapper } = await mountAt(12.5);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '2500.00');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([2500]);
    });

    it('reads digits without a point as cents over an existing amount', async () => {
      const { wrapper } = await mountAt(12.5);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '2500');
      expect(ui.getByLabel('Amount').value).toBe('25.00');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([25]);
    });

    it('reads digits without a point as cents into an empty field', async () => {
      const { wrapper } = await mountAt(0);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '2500');
      expect(ui.getByLabel('Amount').value).toBe('25.00');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([25]);
    });

    it('leaves the amount unchanged when the pasted text is not a number', async () => {
      const { wrapper } = await mountAt(12.5);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, 'lunch');
      expect(ui.getByLabel('Amount').value).toBe('12.50');
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('leaves the amount unchanged when a pasted amount has more than two decimals', async () => {
      const { wrapper } = await mountAt(12.5);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '1.234');
      expect(ui.getByLabel('Amount').value).toBe('12.50');
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('leaves the amount unchanged when thousands separators are misplaced', async () => {
      const { wrapper } = await mountAt(12.5);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '1,25.00');
      expect(ui.getByLabel('Amount').value).toBe('12.50');
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });

    it('accepts the largest amount and leaves a larger pasted amount unchanged', async () => {
      const { wrapper } = await mountAt(0);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '9,999,999,999.99');
      expect(ui.getByLabel('Amount').value).toBe('9,999,999,999.99');
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([9999999999.99]);
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '10,000,000,000.00');
      expect(ui.getByLabel('Amount').value).toBe('9,999,999,999.99');
    });

    it('does not paste over a disabled amount', async () => {
      const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 3, placeholder: 'Amount', disabled: true }, setup: withCurrency });
      await paste(ui.getByLabel('Amount') as HTMLInputElement, '12.00');
      expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    });
  });

  // BAL-45: a typed minus sign is not saved; it asks the parent to toggle the entry type.
  it('asks the parent to toggle when a minus sign is typed, and does not save a negative amount', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 12.5, placeholder: 'Amount' }, setup: withCurrency });
    await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, '-12.50');
    expect(wrapper.emitted('negative-pressed')).toBeTruthy();
    expect((wrapper.emitted('update:modelValue') ?? []).every(([value]) => (value as number) >= 0)).toBe(true);
  });

  // BAL-45: after a backspace or a clear the caret stays at the end, so the next key goes to the end.
  it('keeps the caret at the end after a backspace at the end', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 12.5, placeholder: 'Amount' }, setup: withCurrency });
    const el = ui.getByLabel('Amount') as HTMLInputElement;
    el.focus();
    el.value = '12.5';
    el.setSelectionRange(4, 4);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    expect(el.value).toBe('1.25');
    expect(el.selectionStart).toBe(el.value.length);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([1.25]);
  });

  it('keeps the caret at the end after a backspace that leaves leading zeros', async () => {
    const { wrapper } = await mountWithApp(InputCurrency, { props: { modelValue: 0.01, placeholder: 'Amount' }, setup: withCurrency });
    const el = ui.getByLabel('Amount') as HTMLInputElement;
    el.focus();
    el.value = '0.0';
    el.setSelectionRange(3, 3);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    expect(el.value).toBe('0.00');
    expect(el.selectionStart).toBe(el.value.length);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0]);
  });

  it('keeps the caret at the end of a cleared field so the next digit is the first cent', async () => {
    await mountWithApp(InputCurrency, { props: { modelValue: 12.5, placeholder: 'Amount' }, setup: withCurrency });
    const el = ui.getByLabel('Amount') as HTMLInputElement;
    el.focus();
    el.value = '';
    el.setSelectionRange(0, 0);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    expect(el.value).toBe('0.00');
    expect(el.selectionStart).toBe(el.value.length);
  });

  // BAL-45: the caret stays where the user put it, so a middle edit keeps the caret after the new digit.
  it('keeps the caret after a digit typed in the middle', async () => {
    await mountWithApp(InputCurrency, { props: { modelValue: 12.5, placeholder: 'Amount' }, setup: withCurrency });
    const el = ui.getByLabel('Amount') as HTMLInputElement;
    el.focus();
    el.value = '129.50';
    el.setSelectionRange(3, 3);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    expect(el.value).toBe('129.50');
    expect(el.selectionStart).toBe(3);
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
