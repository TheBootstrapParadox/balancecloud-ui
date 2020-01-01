import Vue from 'vue'
import Vuex from 'vuex'

import app from '@/store/app'
import accounts from '@/store/accounts'
import toolbar from '@/store/toolbar'

Vue.use(Vuex)

const store = new Vuex.Store({
  modules: {
    app,
    accounts,
    toolbar
  }
})

export default store
