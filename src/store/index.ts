import { createStore } from 'vuex';

import app from 'src/store/app';
import auth from 'src/store/auth';
// import admob from 'src/store/admob';
// import adsettings from 'src/store/adsettings';
import accounts from 'src/store/accounts';
import cache from 'src/store/cache';
// import idfa from 'src/store/idfa';
import keyevents from 'src/store/keyevents';
import settings from 'src/store/settings';
import sync from 'src/store/sync';
import transactions from 'src/store/transactions';
import toolbar from 'src/store/toolbar';
import user from 'src/store/user';

const store = createStore({
  modules: {
    app,
    auth,
    accounts,
    // admob,
    // adsettings,
    cache,
    // idfa,
    keyevents,
    settings,
    sync,
    transactions,
    toolbar,
    user
  }
});

createStore({ actions: {} });

export default store;
