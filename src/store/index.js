import Vue from 'vue'
import Vuex from 'vuex'

import app from '@/store/app'
import accounts from '@/store/accounts'

Vue.use(Vuex)

const store = new Vuex.Store({
  modules: {
    app,
    accounts,
  }
})

export default store
