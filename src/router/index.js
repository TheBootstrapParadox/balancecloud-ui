import Vue from 'vue'
import Router from 'vue-router'
import routes from '@/router/routes'
import store from '@/store'

Vue.use(Router)

const router  = new Router({
  routes
})

router.beforeResolve((to, from, next) => {
  store.dispatch('showInterstitialIfAtFive')
  store.dispatch('setToolbarTitle', to.name || 'BalanceCloud')
  store.dispatch('setToolbarBackButtonVisibility',!!to.matched.some(record => record.meta.backButton))
  store.dispatch('setFabVisibility',!!to.matched.some(record => record.meta.fab))
  if(to.matched.some(record => record.meta.requiresAuth)) {
    if(!store.getters.isAuthenticated) {
      next({
        path: '/signin',
        query: { redirect: to.fullPath }
      })
    } else {
      next()
    }
  } else if(to.matched.some(record => record.meta.requiresNoAuth)) {
    if(store.getters.isAuthenticated) {
      next({ path: '/' })
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
