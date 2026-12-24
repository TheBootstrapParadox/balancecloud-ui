import { mountWithApp, useApp } from '../../helpers/mount';
import * as ui from '../../helpers/ui-components';
import { describe, it, expect } from 'vitest';
import InputDate from 'src/components/InputDate.vue';

useApp();

describe('InputDate', () => {
  it('defaults to a date and time field', async () => {
    await mountWithApp(InputDate, { props: { modelValue: '2024-03-05T09:30', placeholder: 'Date' } });
    const input = ui.getByLabel('Date') as HTMLInputElement;
    expect(input.type).toBe('datetime-local');
    expect(input.value).toBe('2024-03-05T09:30');
  });

  it('shows a date only field when asked for one', async () => {
    await mountWithApp(InputDate, { props: { modelValue: '2024-03-05', placeholder: 'Start', type: 'date' } });
    expect((ui.getByLabel('Start') as HTMLInputElement).type).toBe('date');
  });

  it('emits the chosen date', async () => {
    const { wrapper } = await mountWithApp(InputDate, { props: { modelValue: '2024-03-05', placeholder: 'Start', type: 'date' } });
    await ui.typeInto(ui.getByLabel('Start') as HTMLInputElement, '2024-04-01');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['2024-04-01']);
  });

  it('shows a new date when the parent changes modelValue', async () => {
    const { wrapper } = await mountWithApp(InputDate, { props: { modelValue: '2024-03-05', placeholder: 'Start', type: 'date' } });
    await wrapper.setProps({ modelValue: '2025-01-02' });
    expect((ui.getByLabel('Start') as HTMLInputElement).value).toBe('2025-01-02');
  });

  it('is read only when disabled', async () => {
    await mountWithApp(InputDate, { props: { modelValue: '2024-03-05', placeholder: 'Start', type: 'date', disabled: true } });
    expect((ui.getByLabel('Start') as HTMLInputElement).readOnly).toBe(true);
  });
});
