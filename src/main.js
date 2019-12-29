import Vue from 'vue'
import VueOnsen from 'vue-onsenui'
import { sync } from 'vuex-router-sync'
import router from '@/router'
import store from '@/store'

import 'onsenui/css/onsenui.css'
import 'onsenui/css/onsen-css-components.css'

sync(store, router)
Vue.use(VueOnsen)

new Vue({
  router,
  store,
  el: '#app',
  components: {
    App:() => import('@/App.vue')
  },
  template: '<App/>',
})
