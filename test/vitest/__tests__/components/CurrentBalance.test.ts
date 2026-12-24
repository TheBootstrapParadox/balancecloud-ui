import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect, beforeEach } from 'vitest';
import CurrentBalance from 'src/components/CurrentBalance.vue';
import { useSettingsStore } from 'src/stores/settingsStore';

useApp();

const checking = (amount: number, futureAmount = amount) => ({
  id: 'acc-1',
  name: 'Checking',
  accountTypeId: 1,
  accountType: { id: 1, name: 'Checking', withdrawalName: 'Withdrawal', depositName: 'Deposit', depositDefault: false },
  balance: {
    id: 'bal-1', accountId: 'acc-1', amount, futureAmount
  }
});

const settings = (showFuture: boolean) => () => {
  const store = useSettingsStore();
  store.settings.currency = '$';
  store.settings.showFuture = showFuture;
};

const previous = () => ui.findByTestId('balance-previous');
const next = () => ui.findByTestId('balance-next');

describe('CurrentBalance', () => {
  beforeEach(() => ui.enableTouch());

  it('shows the balance as currency under a Balance heading', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(1234.5), showAccountNavigation: false }, setup: settings(false) });
    expect(wrapper.text()).toContain('Balance');
    expect(wrapper.text()).toContain('$1,234.50');
  });

  it('shows a placeholder instead of amounts while the balance is loading', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: { ...checking(0), balance: null }, showAccountNavigation: false }, setup: settings(false) });
    expect(wrapper.text()).not.toContain('Balance');
    expect(wrapper.text()).not.toContain('$');
  });

  it('shows the future balance next to the current one when enabled and they differ', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(100, 150), showAccountNavigation: false }, setup: settings(true) });
    expect(wrapper.text()).toContain('Current:');
    expect(wrapper.text()).toContain('$100.00');
    expect(wrapper.text()).toContain('Future:');
    expect(wrapper.text()).toContain('$150.00');
  });

  it('hides the future balance when it matches the current one', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(100, 100), showAccountNavigation: false }, setup: settings(true) });
    expect(wrapper.text()).not.toContain('Future:');
  });

  it('hides the future balance when the setting is off', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(100, 150), showAccountNavigation: false }, setup: settings(false) });
    expect(wrapper.text()).not.toContain('Future:');
    expect(wrapper.text()).not.toContain('Current:');
  });

  it('shows a negative balance in red for accounts that are not credit', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(-20), showAccountNavigation: false }, setup: settings(false) });
    expect(ui.findByText('$-20.00', wrapper.element)?.classList.contains('red')).toBe(true);
  });

  it('does not show a negative credit balance in red', async () => {
    const credit = { ...checking(-20), accountType: { ...checking(0).accountType, name: 'Credit' } };
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: credit, showAccountNavigation: false }, setup: settings(false) });
    expect(ui.findByText('$-20.00', wrapper.element)?.classList.contains('red')).toBe(false);
  });

  it('offers previous and next account arrows when there is more than one account', async () => {
    await mountWithApp(CurrentBalance, { props: { account: checking(5), showAccountNavigation: true }, setup: settings(false) });
    expect(previous()).not.toBeNull();
    expect(next()).not.toBeNull();
  });

  it('hides the arrows when there is only one account', async () => {
    await mountWithApp(CurrentBalance, { props: { account: checking(5), showAccountNavigation: false }, setup: settings(false) });
    expect(previous()).toBeNull();
    expect(next()).toBeNull();
  });

  it('asks to go to the previous account when the left arrow is clicked', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(5), showAccountNavigation: true }, setup: settings(false) });
    await ui.clickEl(previous() as HTMLElement);
    expect(wrapper.emitted('navigateTo')).toEqual([['prev']]);
  });

  it('asks to go to the next account when the right arrow is clicked', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(5), showAccountNavigation: true }, setup: settings(false) });
    await ui.clickEl(next() as HTMLElement);
    expect(wrapper.emitted('navigateTo')).toEqual([['next']]);
  });

  it('asks for the next account on a swipe left', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(5), showAccountNavigation: true }, setup: settings(false) });
    await ui.swipe(wrapper.element as HTMLElement, 'left');
    expect(wrapper.emitted('navigateTo')).toEqual([['next']]);
  });

  it('asks for the previous account on a swipe right', async () => {
    const { wrapper } = await mountWithApp(CurrentBalance, { props: { account: checking(5), showAccountNavigation: true }, setup: settings(false) });
    await ui.swipe(wrapper.element as HTMLElement, 'right');
    expect(wrapper.emitted('navigateTo')).toEqual([['prev']]);
  });
});
