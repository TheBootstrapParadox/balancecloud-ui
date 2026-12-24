import { useApp, mountWithApp } from '../../helpers/mount';
import { button, settle } from '../../helpers/ui-views';
import { describe, it, expect } from 'vitest';
import Error from 'src/views/Error_ViewNotFound.vue';

useApp();

describe('Error_ViewNotFound', () => {
  it('tells the user the view was not found', async () => {
    const { wrapper } = await mountWithApp(Error, { route: '/app/nowhere', page: true });

    expect(wrapper.text()).toContain('Error');
    expect(wrapper.text()).toContain('View Not Found');
    expect(wrapper.text()).toContain('How did you even get here?');
  });

  it('offers a Reload action that returns to the home page', async () => {
    const { router } = await mountWithApp(Error, { route: '/app/nowhere', page: true });

    button('Reload').click();
    await settle();

    expect(router.currentRoute.value.path).toBe('/');
  });
});
