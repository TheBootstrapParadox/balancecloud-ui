import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputSelect from 'src/components/InputSelect.vue';

useApp();

const options = [
  { label: 'Checking', value: 'a' },
  { label: 'Savings', value: 'b' }
];
const base = {
  placeholder: 'Account',
  options,
  optionLabel: 'label',
  optionValue: 'value'
};

describe('InputSelect', () => {
  it('labels the control and shows the current option', async () => {
    await mountWithApp(InputSelect, { props: { ...base, modelValue: 'b' } });
    const combobox = ui.getByLabel('Account');
    expect(combobox.getAttribute('role')).toBe('combobox');
    expect(ui.findByText('Savings')).not.toBeNull();
  });

  it('lists every option when opened', async () => {
    await mountWithApp(InputSelect, { props: { ...base, modelValue: 'a' } });
    await ui.openSelect(ui.getByLabel('Account'));
    expect(ui.openOptions().map(ui.textOf)).toEqual(['Checking', 'Savings']);
  });

  it('emits the value of the chosen option', async () => {
    const { wrapper } = await mountWithApp(InputSelect, { props: { ...base, modelValue: 'a' } });
    await ui.openSelect(ui.getByLabel('Account'));
    await ui.chooseOption('Savings');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b']);
  });

  it('does not open when disabled', async () => {
    await mountWithApp(InputSelect, { props: { ...base, modelValue: 'a', disabled: true } });
    await ui.clickEl(ui.findByText('Checking') as HTMLElement);
    expect(ui.openOptions()).toEqual([]);
  });

  it('emits the typed text to the parent to filter with when use-input is on', async () => {
    const { wrapper } = await mountWithApp(InputSelect, { props: { ...base, modelValue: null, useInput: true } });
    await ui.filterSelect(ui.getByLabel('Account') as HTMLInputElement, 'Sav');
    const filters = wrapper.emitted('filter') ?? [];
    expect(filters.map(([event]) => (event as { val: string }).val)).toContain('Sav');
  });
});
