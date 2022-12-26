import Vue from 'vue';
import Vuex from 'vuex';

import app from './app';
import auth from './auth';
import admob from './admob';
import adsettings from './adsettings';
import accounts from './accounts';
import cache from './cache';
import idfa from './idfa';
import keyevents from './keyevents';
import settings from './settings';
import transactions from './transactions';
import toolbar from './toolbar';
import user from './user';

Vue.use(Vuex);

const store = new Vuex.Store({
  modules: {
    app,
    auth,
    accounts,
    admob,
    adsettings,
    cache,
    idfa,
    keyevents,
    settings,
    transactions,
    toolbar,
    user,
  },
});

export default store;
