import { useApp, mountWithApp } from '../../helpers/mount';
import { settle } from '../../helpers/ui-views';
import { describe, it, expect } from 'vitest';
import { useAuthStore } from 'src/stores/authStore';
import ZIndex from 'src/views/ZIndex.vue';

useApp();

describe('ZIndex (entry redirect)', () => {
  it('sends a signed-in user to their accounts', async () => {
    const { router } = await mountWithApp(ZIndex, {
      route: '/',
      setup: () => { useAuthStore().accessToken = 'token'; }
    });
    await settle();

    expect(router.currentRoute.value.path).toBe('/app/accounts');
  });

  it('sends a signed-out user to sign in', async () => {
    const { router } = await mountWithApp(ZIndex, { route: '/' });
    await settle();

    expect(router.currentRoute.value.path).toBe('/signin');
  });
});
