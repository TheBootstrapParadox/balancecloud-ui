import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputText from 'src/components/InputText.vue';

useApp();

describe('InputText', () => {
  it('labels the field with the placeholder and shows the value', async () => {
    await mountWithApp(InputText, { props: { modelValue: 'Rent', placeholder: 'Account name' } });
    expect((ui.getByLabel('Account name') as HTMLInputElement).value).toBe('Rent');
  });

  it('emits the new text as the user types', async () => {
    const { wrapper } = await mountWithApp(InputText, { props: { modelValue: '', placeholder: 'Notes' } });
    await ui.typeInto(ui.getByLabel('Notes') as HTMLInputElement, 'Weekly shop');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Weekly shop']);
  });

  it('shows a new value when the parent changes modelValue', async () => {
    const { wrapper } = await mountWithApp(InputText, { props: { modelValue: 'old', placeholder: 'Notes' } });
    await wrapper.setProps({ modelValue: 'new' });
    expect((ui.getByLabel('Notes') as HTMLInputElement).value).toBe('new');
  });

  it('is read only when disabled', async () => {
    await mountWithApp(InputText, { props: { modelValue: 'Locked', placeholder: 'Notes', disabled: true } });
    expect((ui.getByLabel('Notes') as HTMLInputElement).readOnly).toBe(true);
  });

  it('can be focused through its exposed focus method', async () => {
    const { wrapper } = await mountWithApp(InputText, { props: { modelValue: '', placeholder: 'Notes' } });
    (wrapper.vm as unknown as { focus: () => void }).focus();
    expect(document.activeElement).toBe(ui.getByLabel('Notes'));
  });
});
