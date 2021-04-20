import Vue from 'vue'
import Router from 'vue-router'
import routes from '@/router/routes'
import Store from '@/store'

Vue.use(Router)

const router  = new Router({ routes })

router.beforeResolve((to, from, next) => {
  Store.dispatch('showInterstitialIfAtFive')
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
      next({ path: '/' })
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
