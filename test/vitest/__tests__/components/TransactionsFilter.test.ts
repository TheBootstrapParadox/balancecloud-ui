import {
  mountWithApp, useApp, setViewport
} from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import TransactionsFilter from 'src/components/TransactionsFilter.vue';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

useApp();

const saved = (overrides: Record<string, unknown> = {}) => ({
  name: '',
  daysBack: 0,
  showCleared: false,
  showFuture: false,
  ...overrides
});
const mountFilter = (show = true, modelValue = saved(), viewport: 'phone' | 'desktop' = 'desktop') => mountWithApp(TransactionsFilter, {
  props: { show, modelValue },
  viewport,
  setup: viewport === 'phone' ? ui.settleViewport : undefined
});
const nameField = () => ui.getByLabel('Filter by Transaction Name') as HTMLInputElement;
const submitted = (wrapper: { emitted: (name: string) => unknown[][] | undefined }) => wrapper.emitted('submit')?.at(-1)?.[0] as Record<string, unknown>;

describe('TransactionsFilter', () => {
  it('is hidden when show is false', async () => {
    const { wrapper } = await mountFilter(false);
    expect(wrapper.isVisible()).toBe(false);
  });

  it('is visible when show is true', async () => {
    const { wrapper } = await mountFilter(true);
    expect(wrapper.isVisible()).toBe(true);
  });

  it('shows "No limit" for days back until a limit is set', async () => {
    await mountFilter();
    expect(ui.findByText('Days Back: No limit')).not.toBeNull();
  });

  it('sends the typed name without surrounding spaces when filtering', async () => {
    const { wrapper } = await mountFilter();
    await ui.typeInto(nameField(), '  Gas  ');
    await ui.clickEl(ui.getButton('Filter'));
    expect(submitted(wrapper)).toMatchObject({ name: 'Gas' });
  });

  it('reports the filter through update:modelValue as well', async () => {
    const { wrapper } = await mountFilter();
    await ui.typeInto(nameField(), 'Rent');
    await ui.clickEl(ui.getButton('Filter'));
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toMatchObject({ name: 'Rent' });
  });

  it('shows the days back the slider is set to, in steps of 30', async () => {
    const { wrapper } = await mountFilter();
    await ui.pressSliderKey(document.querySelector('[role="slider"]') as HTMLElement, 'ArrowRight', 2);
    expect(ui.findByText('Days Back: 60')).not.toBeNull();
    await ui.clickEl(ui.getButton('Filter'));
    expect(submitted(wrapper)).toMatchObject({ daysBack: 60 });
  });

  it('shows "No limit" again when the slider is back at zero', async () => {
    await mountFilter(true, saved({ daysBack: 30 }));
    await ui.pressSliderKey(document.querySelector('[role="slider"]') as HTMLElement, 'ArrowLeft', 1);
    expect(ui.findByText('Days Back: No limit')).not.toBeNull();
  });

  it('turns cleared transactions on from the wide-screen switch', async () => {
    const { wrapper } = await mountFilter();
    await ui.clickSwitch(ui.switchFor('Show Cleared Transactions'));
    await ui.clickEl(ui.getButton('Filter'));
    expect(submitted(wrapper)).toMatchObject({ showCleared: true, showFuture: false });
  });

  it('turns future transactions on from the wide-screen switch', async () => {
    const { wrapper } = await mountFilter();
    await ui.clickSwitch(ui.switchFor('Show Future Transactions'));
    await ui.clickEl(ui.getButton('Filter'));
    expect(submitted(wrapper)).toMatchObject({ showFuture: true, showCleared: false });
  });

  it('on a phone, shows Cleared and Future as buttons instead of switches', async () => {
    await mountFilter(true, saved(), 'phone');
    expect(ui.findButton('Cleared')).not.toBeNull();
    expect(ui.findButton('Future')).not.toBeNull();
    expect(ui.findByText('Show Cleared Transactions')).toBeNull();
  });

  it('on a phone, tapping Cleared turns cleared transactions on', async () => {
    const { wrapper } = await mountFilter(true, saved(), 'phone');
    await ui.clickEl(ui.getButton('Cleared'));
    await ui.clickEl(ui.getButton('Filter'));
    expect(submitted(wrapper)).toMatchObject({ showCleared: true });
  });

  it('cancel asks the parent to close the filter without filtering', async () => {
    const { wrapper } = await mountFilter();
    await ui.clickEl(ui.getButton('Cancel'));
    expect(wrapper.emitted('cancel')).toEqual([[true]]);
    expect(wrapper.emitted('submit')).toBeUndefined();
  });

  it('Escape closes the filter', async () => {
    const { pinia, wrapper } = await mountFilter();
    useKeyeventsStore(pinia).addKeyEvent({ key: 'escape' } as KeyboardEvent);
    await ui.settle();
    expect(wrapper.emitted('cancel')).toEqual([[true]]);
  });

  it('Enter applies the filter while it is open', async () => {
    const { pinia, wrapper } = await mountFilter();
    useKeyeventsStore(pinia).addKeyEvent({ key: 'enter' } as KeyboardEvent);
    await ui.settle();
    expect(wrapper.emitted('submit')).toHaveLength(1);
  });

  it('reloads the saved filter each time it is opened', async () => {
    const { wrapper } = await mountFilter(false, saved({ name: 'Rent' }));
    await wrapper.setProps({ show: true });
    expect(nameField().value).toBe('Rent');
  });

  // KNOWN DEFECT: TransactionsFilter watches the global latest key press and submits
  // the filter on Enter even when the filter is closed, so pressing Enter anywhere on
  // the transactions page re-applies the filter. User effect: an unexpected refilter.
  // Ticket: BAL-25
  it.fails('KNOWN DEFECT: Enter does not apply the filter while it is closed', async () => {
    const { pinia, wrapper } = await mountFilter(false);
    useKeyeventsStore(pinia).addKeyEvent({ key: 'enter' } as KeyboardEvent);
    await ui.settle();
    expect(wrapper.emitted('submit')).toBeUndefined();
  });
});
