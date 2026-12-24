import {
  mountWithApp, useApp, reply, networkError, requests
} from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import StartingBalance from 'src/components/StartingBalance.vue';
import { useSettingsStore } from 'src/stores/settingsStore';

useApp();

const account = {
  id: 'acc-1', name: 'Checking', accountTypeId: 1, startingBalance: null
};
const withCurrency = () => {
  useSettingsStore().settings.currency = '$';
};

const saves = () => requests.filter((r) => r.method === 'PUT');

async function enterAmountAndSave(amount: string) {
  await ui.typeInto(ui.getByLabel('Amount') as HTMLInputElement, amount);
  await ui.clickEl(ui.getButton('Save'));
}

describe('StartingBalance', () => {
  it('asks for the starting balance', async () => {
    const { wrapper } = await mountWithApp(StartingBalance, { props: { account }, setup: withCurrency });
    expect(wrapper.text()).toContain('Enter your starting Balance');
    expect(ui.getByLabel('Amount')).toBeTruthy();
  });

  it('saves to the account being edited', async () => {
    reply('put', 'accounts/acc-1', { ...account, startingBalance: 25 });
    await mountWithApp(StartingBalance, { props: { account }, setup: withCurrency });
    await enterAmountAndSave('2500');
    expect(saves().length).toBeGreaterThan(0);
    expect(saves()[0].url.pathname).toMatch(/\/accounts\/acc-1$/);
    expect(saves()[0].body).toMatchObject({ id: 'acc-1' });
  });

  // KNOWN DEFECT: the template's ref="newStartingBalance" has the same name as the script
  // ref, so Vue points the script variable at the input component. The save then reads
  // no amount and sends startingBalance: null, so the typed starting balance is never saved.
  // Ticket: BAL-15
  it.fails('KNOWN DEFECT: sends the typed starting balance', async () => {
    reply('put', 'accounts/acc-1', { ...account, startingBalance: 25 });
    await mountWithApp(StartingBalance, { props: { account }, setup: withCurrency });
    await enterAmountAndSave('2500');
    expect(saves()[0]?.body).toMatchObject({ startingBalance: 25 });
  });

  it('tells the parent the balance was saved', async () => {
    reply('put', 'accounts/acc-1', { ...account, startingBalance: 25 });
    const { wrapper } = await mountWithApp(StartingBalance, { props: { account }, setup: withCurrency });
    await enterAmountAndSave('2500');
    expect(wrapper.emitted('starting-balance-updated')).toBeTruthy();
  });

  it('does not tell the parent when the save fails', async () => {
    networkError('put', 'accounts/acc-1');
    const { wrapper } = await mountWithApp(StartingBalance, { props: { account }, setup: withCurrency });
    await enterAmountAndSave('2500');
    expect(wrapper.emitted('starting-balance-updated')).toBeUndefined();
  });

  // KNOWN DEFECT: the Save button has both @click="doSaveAccount" and a submit
  // type inside a form with @submit.prevent="doSaveAccount", so one click saves twice.
  // Ticket: BAL-15
  it.fails('KNOWN DEFECT: one click on Save sends one save request', async () => {
    reply('put', 'accounts/acc-1', { ...account, startingBalance: 25 });
    await mountWithApp(StartingBalance, { props: { account }, setup: withCurrency });
    await enterAmountAndSave('2500');
    expect(saves()).toHaveLength(1);
  });
});
