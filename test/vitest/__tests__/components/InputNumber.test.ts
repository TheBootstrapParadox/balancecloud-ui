import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputNumber from 'src/components/InputNumber.vue';

useApp();

describe('InputNumber', () => {
  it('shows the value in a number field labelled with the placeholder', async () => {
    await mountWithApp(InputNumber, { props: { modelValue: 5, placeholder: 'Repeat every' } });
    const input = ui.getByLabel('Repeat every') as HTMLInputElement;
    expect(input.type).toBe('number');
    expect(input.value).toBe('5');
  });

  it('emits a number when the user types', async () => {
    const { wrapper } = await mountWithApp(InputNumber, { props: { modelValue: 1, placeholder: 'Repeat every' } });
    await ui.typeInto(ui.getByLabel('Repeat every') as HTMLInputElement, '7');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([7]);
  });

  it('applies the minimum', async () => {
    await mountWithApp(InputNumber, { props: { modelValue: 1, placeholder: 'Repeat every', min: 1 } });
    expect(ui.getByLabel('Repeat every').getAttribute('min')).toBe('1');
  });

  it('shows a new value when the parent changes modelValue', async () => {
    const { wrapper } = await mountWithApp(InputNumber, { props: { modelValue: 1, placeholder: 'Repeat every' } });
    await wrapper.setProps({ modelValue: 9 });
    expect((ui.getByLabel('Repeat every') as HTMLInputElement).value).toBe('9');
  });

  it('is read only when disabled', async () => {
    await mountWithApp(InputNumber, { props: { modelValue: 1, placeholder: 'Repeat every', disabled: true } });
    expect((ui.getByLabel('Repeat every') as HTMLInputElement).readOnly).toBe(true);
  });

  it('can be focused through its exposed focus method', async () => {
    const { wrapper } = await mountWithApp(InputNumber, { props: { modelValue: 1, placeholder: 'Repeat every' } });
    (wrapper.vm as unknown as { focus: () => void }).focus();
    expect(document.activeElement).toBe(ui.getByLabel('Repeat every'));
  });
});
