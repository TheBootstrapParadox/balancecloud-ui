import Vue from 'vue'
import VueOnsen from 'vue-onsenui'
import VueCurrencyInput from 'vue-currency-input'
import { VueSpinners } from '@saeris/vue-spinners'
import moment from 'moment'

import { sync } from 'vuex-router-sync'
import router from '@/router'
import store from '@/store'

import Messages from '@/utils/messages'

import 'onsenui/css/onsenui.css'
import 'onsenui/css/onsen-css-components.css'

sync(store, router)

Vue.use(VueOnsen)
Vue.use(VueSpinners)
Vue.use(VueCurrencyInput, {
  globalOptions: {
    currency: 'USD'
  }
})

Vue.use(Messages)

window.currencySymbol = '$';

Vue.filter('toCurrency', (value) => {
  if (typeof value !== 'number') {
    return value
  } else {
    var formatter = new Intl.NumberFormat('en-US', {
      // style: 'currency',
      // currency: 'USD',
      minimumFractionDigits: 2
    })
    return currencySymbol + formatter.format(value)
  }
})

Vue.filter('initials', (value) => {
  let words = value.split(' ')
  return words.map(v => v.substr(0,1).toUpperCase()).join('')
})

Vue.filter('date', (value) => {
  return moment.utc(value).local().format('L LT')
})

new Vue({
  router,
  store,
  el: '#app',
  components: {
    App:() => import('@/App.vue')
  },
  created() {},
  template: '<App/>',
})
