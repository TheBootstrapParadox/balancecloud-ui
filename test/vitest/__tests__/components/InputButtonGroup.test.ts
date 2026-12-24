import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputButtonGroup from 'src/components/InputButtonGroup.vue';

useApp();

const options = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' }
];

describe('InputButtonGroup', () => {
  it('shows the placeholder as a caption above the buttons', async () => {
    await mountWithApp(InputButtonGroup, { props: { modelValue: 'weekly', placeholder: 'How often', options } });
    expect(ui.findByText('How often')).not.toBeNull();
  });

  it('shows one button per option', async () => {
    await mountWithApp(InputButtonGroup, { props: { modelValue: 'weekly', options } });
    expect(ui.findButton('Weekly')).not.toBeNull();
    expect(ui.findButton('Monthly')).not.toBeNull();
  });

  it('emits the value of the button that was clicked', async () => {
    const { wrapper } = await mountWithApp(InputButtonGroup, { props: { modelValue: 'weekly', options } });
    await ui.clickEl(ui.getButton('Monthly'));
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['monthly']);
  });

  it('shows no buttons when there are no options', async () => {
    await mountWithApp(InputButtonGroup, { props: { modelValue: '', options: [] } });
    expect(document.querySelectorAll('button').length).toBe(0);
  });

  it('does not emit when disabled', async () => {
    const { wrapper } = await mountWithApp(InputButtonGroup, { props: { modelValue: 'weekly', options, disabled: true } });
    await ui.clickEl(ui.getButton('Monthly'));
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('highlights the button for the current value', async () => {
    await mountWithApp(InputButtonGroup, { props: { modelValue: 'monthly', options } });
    expect(ui.isChosenButton('Monthly')).toBe(true);
    expect(ui.isChosenButton('Weekly')).toBe(false);
  });

  // KNOWN DEFECT: InputButtonGroup copies modelValue once at setup and never watches the prop,
  // so a value the parent sets later is not highlighted. No view uses it today, so the
  // user effect is latent.
  // Ticket: no ticket: unused component, removed in BAL-5
  it.fails('KNOWN DEFECT: highlights a new modelValue set by the parent', async () => {
    const { wrapper } = await mountWithApp(InputButtonGroup, { props: { modelValue: 'weekly', options } });
    await wrapper.setProps({ modelValue: 'monthly' });
    expect(ui.isChosenButton('Monthly')).toBe(true);
  });
});
