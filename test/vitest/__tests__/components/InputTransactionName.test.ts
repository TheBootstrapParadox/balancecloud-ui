import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputTransactionName from 'src/components/InputTransactionName.vue';
import { useTransactionsStore } from 'src/stores/transactionsStore';

useApp();

const names = [
  { id: 'n1', userId: 'u', name: 'Groceries' },
  { id: 'n2', userId: 'u', name: 'Gas' },
  { id: 'n3', userId: 'u', name: 'Rent' }
];
const withNames = () => {
  useTransactionsStore().transactionNames = names;
};

describe('InputTransactionName', () => {
  it('labels the field "Transaction name" and shows the current name', async () => {
    await mountWithApp(InputTransactionName, { props: { modelValue: 'Gas' }, setup: withNames });
    expect((ui.getByLabel('Transaction name') as HTMLInputElement).value).toBe('Gas');
  });

  it('suggests the saved names when opened', async () => {
    await mountWithApp(InputTransactionName, { props: { modelValue: 'Gas' }, setup: withNames });
    await ui.openSelect(ui.getByLabel('Transaction name'));
    expect(ui.openOptions().map(ui.textOf)).toEqual(['Groceries', 'Gas', 'Rent']);
  });

  it('narrows the suggestions to names containing what was typed, ignoring case', async () => {
    await mountWithApp(InputTransactionName, { props: { modelValue: 'Gas' }, setup: withNames });
    await ui.filterSelect(ui.getByLabel('Transaction name') as HTMLInputElement, 'GA');
    expect(ui.openOptions().map(ui.textOf)).toEqual(['Gas']);
  });

  it('does not narrow the suggestions to one letter', async () => {
    await mountWithApp(InputTransactionName, { props: { modelValue: 'Gas' }, setup: withNames });
    await ui.filterSelect(ui.getByLabel('Transaction name') as HTMLInputElement, 'R');
    // The component aborts the filter below two letters, which closes the menu rather than
    // showing a one-letter match; either way the list is not narrowed to 'Rent'.
    const shown = ui.openOptions().map(ui.textOf);
    expect(shown).not.toEqual(['Rent']);
    expect(shown.length === 0 || shown.length === 3).toBe(true);
  });

  // Typed text is saved only when a suggestion is picked or Enter is pressed; see InputSelect.
  it('emits the name the user picks', async () => {
    const { wrapper } = await mountWithApp(InputTransactionName, { props: { modelValue: 'Gas' }, setup: withNames });
    await ui.openSelect(ui.getByLabel('Transaction name'));
    await ui.chooseOption('Rent');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['Rent']);
  });

});
