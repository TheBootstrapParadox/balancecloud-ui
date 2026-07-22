import type { Router } from 'vue-router';
import { createRouter, createWebHashHistory } from 'vue-router';

import routes from 'src/router/routes';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useAppStore } from 'src/stores/appStore';
import { useAuthStore } from 'src/stores/authStore';

const router: Router = createRouter(
  {
    routes,
    history: createWebHashHistory(process.env.VUE_ROUTER_BASE)
  }
);

router.beforeResolve((to, _, next) => {
  const toolbarStore = useToolbarStore();
  const appStore = useAppStore();
  const authStore = useAuthStore();

  toolbarStore.setToolbarTitle((to.name as string) || 'BalanceCloud');
  toolbarStore.setToolbarBackButtonVisibility(!!to.matched.some((record) => record.meta.backButton));
  appStore.setFabVisibility(!!to.matched.some((record) => record.meta.fab));
  if (to.matched.some((record) => record.meta.requiresAuth)) {
    if (!authStore.isAuthenticated) {
      next({
        path: '/signin',
        query: { redirect: to.fullPath }
      });
    } else {
      next();
    }
  } else if (to.matched.some((record) => record.meta.requiresNoAuth)) {
    if (authStore.isAuthenticated) {
      next({ path: '/app/accounts' });
    } else {
      next();
    }
  } else {
    next();
  }
});

export default router;
