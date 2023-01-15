import Vue from 'vue';
import VueRouter from 'vue-router';
import { Platform } from 'quasar';

import store from 'src/store';
import routes from './routes';

Vue.use(VueRouter);

const Router = new VueRouter(
  {
    routes,
    mode: process.env.VUE_ROUTER_MODE,
    base: process.env.VUE_ROUTER_BASE
  }
);

Router.beforeResolve((to, prev, next) => {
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

export default Router;
