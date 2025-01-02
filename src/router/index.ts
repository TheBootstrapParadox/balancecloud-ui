import type { Router } from 'vue-router';
import { createRouter, createWebHashHistory } from 'vue-router';
import { Platform } from 'quasar';

import store from 'src/store';
import routes from 'src/router/routes';

const router: Router = createRouter(
  {
    routes,
    history: createWebHashHistory(process.env.VUE_ROUTER_BASE)
  }
);

router.beforeResolve((to, _, next) => {
  const { dispatch, getters } = store;
  if (Platform.is.cordova) store.dispatch('showInterstitialIfAtThreshold');
  dispatch('setToolbarTitle', to.name || 'BalanceCloud');
  dispatch('setToolbarBackButtonVisibility', !!to.matched.some((record) => record.meta.backButton));
  dispatch('setFabVisibility', !!to.matched.some((record) => record.meta.fab));
  if (to.matched.some((record) => record.meta.requiresAuth)) {
    if (!getters.isAuthenticated) {
      next({
        path: '/signin',
        query: { redirect: to.fullPath }
      });
    } else {
      next();
    }
  } else if (to.matched.some((record) => record.meta.requiresNoAuth)) {
    if (getters.isAuthenticated) {
      next({ path: '/app/accounts' });
    } else {
      next();
    }
  } else {
    next();
  }
});

export default router;
