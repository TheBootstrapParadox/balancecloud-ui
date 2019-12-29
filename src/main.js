import Vue from 'vue'
import { sync } from 'vuex-router-sync'

import router from '@/router'
import store from '@/store'
sync(store, router)

new Vue({
  el: '#app',
  components: {
    App:() => import('@/App.vue')
  },
  template: '<App/>',
})
