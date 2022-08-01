import Vue from 'vue'
import VueRouter from 'vue-router'

import { Platform } from 'quasar'

import routes from './routes'
import Store from 'src/store'

// import api from "src/api"

Vue.use(VueRouter)

const Router = new VueRouter(
  {
    routes,
    mode: process.env.VUE_ROUTER_MODE,
    base: process.env.VUE_ROUTER_BASE
  }
)

let sessionRouteVar = 0

Router.beforeResolve((to, from, next) => {

  // const postObject = {
  //   isAuthenticated: Store.getters.isAuthenticated,
  //   from: from.fullPath,
  //   to: to.fullPath
  // }
  // if (Store.getters.currentUser) {
  //   postObject.userId = Store.getters.currentUser.id
  // }

  // postObject.id = sessionRouteVar++
  // api.post('/url-trace',postObject)

  // if (Platform.is.cordova) Store.dispatch('showInterstitialIfAtThreshold')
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
      next({ path: '/app/accounts' })
    } else {
      next()
    }
  } else {
    next()
  }
})


export default Router