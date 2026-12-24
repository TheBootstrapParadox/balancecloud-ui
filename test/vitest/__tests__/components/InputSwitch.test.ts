import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputSwitch from 'src/components/InputSwitch.vue';

useApp();

const sw = () => document.querySelector('[role="switch"]') as HTMLElement;

describe('InputSwitch', () => {
  it('is on when modelValue is true', async () => {
    await mountWithApp(InputSwitch, { props: { modelValue: true } });
    expect(ui.isSwitchOn(sw())).toBe(true);
  });

  it('is off when modelValue is false', async () => {
    await mountWithApp(InputSwitch, { props: { modelValue: false } });
    expect(ui.isSwitchOn(sw())).toBe(false);
  });

  it('emits the new state when clicked', async () => {
    const { wrapper } = await mountWithApp(InputSwitch, { props: { modelValue: false } });
    await ui.clickSwitch(sw());
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([true]);
  });

  it('does not change when disabled', async () => {
    const { wrapper } = await mountWithApp(InputSwitch, { props: { modelValue: false, disabled: true } });
    await ui.clickSwitch(sw());
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  // KNOWN DEFECT: InputSwitch copies modelValue once at setup and never watches the prop,
  // so a value the parent sets later is not shown. No view uses InputSwitch today, so the
  // user effect is latent; InputText and InputNumber do follow the prop.
  // Ticket: no ticket: unused component, removed in BAL-5
  it.fails('KNOWN DEFECT: shows a new value when the parent changes modelValue', async () => {
    const { wrapper } = await mountWithApp(InputSwitch, { props: { modelValue: false } });
    await wrapper.setProps({ modelValue: true });
    expect(ui.isSwitchOn(sw())).toBe(true);
  });
});
