import Vue from 'vue'
import VueRouter from 'vue-router'

import { Platform } from 'quasar'

import routes from './routes'
import Store from 'src/store'

Vue.use(VueRouter)

const Router = new VueRouter(
  {
    routes,
    mode: process.env.VUE_ROUTER_MODE,
    base: process.env.VUE_ROUTER_BASE
  }
)

Router.beforeResolve((to, from, next) => {
  if (Platform.is.cordova) Store.dispatch('showInterstitialIfAtFive')
  Store.dispatch('setToolbarTitle', to.name || 'BalanceCloud')
  Store.dispatch('setToolbarBackButtonVisibility',!!to.matched.some(record => record.meta.backButton))
  Store.dispatch('setFabVisibility',!!to.matched.some(record => record.meta.fab))
  if(to.matched.some(record => record.meta.requiresAuth)) {
    if(!Store.getters.isAuthenticated) {
      next({
        path: '/signin',
        query: { redirect: to.fullPath }
      })
    } else {
      next()
    }
  } else if(to.matched.some(record => record.meta.requiresNoAuth)) {
    if(Store.getters.isAuthenticated) {
      next({ path: '/app' })
    } else {
      next()
    }
  } else {
    next()
  }
})


export default Router