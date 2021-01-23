import Vue from 'vue'
import Vuex from 'vuex'

import app from '@/store/app'
import auth from '@/store/auth'
import admob from '@/store/admob'
import adsettings from '@/store/adsettings'
import accounts from '@/store/accounts'
import cache from '@/store/cache'
import keyevents from '@/store/keyevents'
import settings from '@/store/settings'
import toolbar from '@/store/toolbar'
import user from '@/store/user'

Vue.use(Vuex)

const store = new Vuex.Store({
  modules: {
    app,
    auth,
    accounts,
    admob,
    adsettings,
    cache,
    keyevents,
    settings,
    toolbar,
    user
  }
})

export default store
