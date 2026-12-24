import { mountWithApp, useApp } from '../../helpers/mount';
import { describe, it, expect } from 'vitest';
import { getAllByRole } from '../../helpers/ui-components';
import SkeletonList from 'src/components/SkeletonList.vue';

useApp();

describe('SkeletonList', () => {
  it('shows five placeholder rows by default', async () => {
    const { wrapper } = await mountWithApp(SkeletonList);
    expect(getAllByRole('listitem', wrapper.element).length).toBe(5);
  });

  it('shows as many rows as the length asks for', async () => {
    const { wrapper } = await mountWithApp(SkeletonList, { props: { length: 15 } });
    expect(getAllByRole('listitem', wrapper.element).length).toBe(15);
  });

  it('shows no text, only placeholders', async () => {
    const { wrapper } = await mountWithApp(SkeletonList, { props: { length: 3 } });
    expect(wrapper.text()).toBe('');
  });
});
