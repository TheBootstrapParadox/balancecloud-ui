import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputTransactionType from 'src/components/InputTransactionType.vue';

useApp();

const customType = {
  id: 2, name: 'Checking', withdrawalName: 'Spend', depositName: 'Income', depositDefault: true
};

describe('InputTransactionType (wide screen)', () => {
  it('asks whether the transaction is a deposit, using the account wording', async () => {
    await mountWithApp(InputTransactionType, { props: { modelValue: true, accountType: customType } });
    expect(ui.findByText('Income?')).not.toBeNull();
  });

  it('falls back to Deposit when the account has no deposit name', async () => {
    await mountWithApp(InputTransactionType, { props: { modelValue: true } });
    expect(ui.findByText('Deposit?')).not.toBeNull();
  });

  it('shows the switch on for a deposit', async () => {
    await mountWithApp(InputTransactionType, { props: { modelValue: true } });
    expect(ui.isSwitchOn(document.querySelector('[role="switch"]') as HTMLElement)).toBe(true);
  });

  it('emits false when switched to a withdrawal', async () => {
    const { wrapper } = await mountWithApp(InputTransactionType, { props: { modelValue: true } });
    await ui.clickSwitch(document.querySelector('[role="switch"]') as HTMLElement);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });
});

describe('InputTransactionType (phone)', () => {
  it('offers the two choices as buttons with the account wording', async () => {
    await mountWithApp(InputTransactionType, { props: { modelValue: true, accountType: customType }, viewport: 'phone', setup: ui.settleViewport });
    expect(ui.findByText('Type of transaction')).not.toBeNull();
    expect(ui.findButton('Income')).not.toBeNull();
    expect(ui.findButton('Spend')).not.toBeNull();
  });

  it('emits true for the deposit button', async () => {
    const { wrapper } = await mountWithApp(InputTransactionType, { props: { modelValue: false, accountType: customType }, viewport: 'phone', setup: ui.settleViewport });
    await ui.clickEl(ui.getButton('Income'));
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([true]);
  });

  it('emits false for the withdrawal button', async () => {
    const { wrapper } = await mountWithApp(InputTransactionType, { props: { modelValue: true, accountType: customType }, viewport: 'phone', setup: ui.settleViewport });
    await ui.clickEl(ui.getButton('Spend'));
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([false]);
  });
});
