import Vue from 'vue';
import VueRouter from 'vue-router';

import Store from 'src/store';
import routes from './routes';

// import api from "src/api"

Vue.use(VueRouter);

const Router = new VueRouter(
  {
    routes,
    mode: process.env.VUE_ROUTER_MODE,
    base: process.env.VUE_ROUTER_BASE,
  },
);

Router.beforeResolve((to, prev, next) => {
  Store.dispatch('setToolbarTitle', to.name || 'BalanceCloud');
  Store.dispatch('setToolbarBackButtonVisibility', !!to.matched.some((record) => record.meta.backButton));
  Store.dispatch('setFabVisibility', !!to.matched.some((record) => record.meta.fab));
  if (to.matched.some((record) => record.meta.requiresAuth)) {
    if (!Store.getters.isAuthenticated) {
      next({
        path: '/signin',
        query: { redirect: to.fullPath },
      });
    } else {
      next();
    }
  } else if (to.matched.some((record) => record.meta.requiresNoAuth)) {
    if (Store.getters.isAuthenticated) {
      next({ path: '/app/accounts' });
    } else {
      next();
    }
  } else {
    next();
  }
});

export default Router;
