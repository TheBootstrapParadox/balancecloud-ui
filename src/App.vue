<template>
  <router-view v-if="ready" id="q-app" />
  <q-layout v-else view="hHh lpR fFf">
    <q-page-container>
      <q-page>
        <q-header>
          <q-toolbar>
            <q-toolbar-title>
              BalanceCloud
            </q-toolbar-title>
          </q-toolbar>
        </q-header>

        <div class="q-pa-md">
          <q-item style="max-width: 300px">
            <q-item-section avatar>
              <q-skeleton type="QAvatar" />
            </q-item-section>

            <q-item-section>
              <q-item-label>
                <q-skeleton type="text" />
              </q-item-label>
              <q-item-label caption>
                <q-skeleton type="text" width="65%" />
              </q-item-label>
            </q-item-section>
          </q-item>

          <q-item style="max-width: 300px">
            <q-item-section avatar>
              <q-skeleton type="QAvatar" />
            </q-item-section>

            <q-item-section>
              <q-item-label>
                <q-skeleton type="text" />
              </q-item-label>
              <q-item-label caption>
                <q-skeleton type="text" width="90%" />
              </q-item-label>
            </q-item-section>
          </q-item>

          <q-item style="max-width: 300px">
            <q-item-section avatar>
              <q-skeleton type="QAvatar" />
            </q-item-section>

            <q-item-section>
              <q-item-label>
                <q-skeleton type="text" width="35%" />
              </q-item-label>
              <q-item-label caption>
                <q-skeleton type="text" />
              </q-item-label>
            </q-item-section>
          </q-item>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script>
import Storage from 'src/utils/storage';
// import firebase from "firebase/app"
// import firebaseui from 'firebaseui'

export default {
  name: 'App',
  data() {
    return {
      ready: false
    };
  },
  watch: {
    '$q.screen.name': 'doResizeScreen'
  },
  created() {
    this.$store.dispatch('initialize')
      .then(() => {
        // Cordova vs non-cordova:
        if (this.$q.platform.is.cordova) {
          this.prepareCordovaInitialization();
        } else {
          this.prepareWebInitialization();
        }
      });

    this.setDarkModePreference();
  },
  mounted() {
    // window.Quasar = this.$q;
  },
  methods: {
    loadAdSense() {
      if (this.$q.platform.is.cordova) {
        return;
      }

      const dataAdClientElement = document.createElement('script');
      const scriptElement = document.createElement('script');

      dataAdClientElement.setAttribute('data-ad-client', process.env.ADSENSE_CLIENT_ID);
      scriptElement.setAttribute('src', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js');

      document.body.appendChild(dataAdClientElement);
      setTimeout(() => {
        document.body.appendChild(scriptElement);
      }, 1000);
    },

    prepareAdMobInitialization() {
      if (this.$q.platform.is.cordova) {
        document.addEventListener('deviceready', async () => {
          console.warn("DEVICE IS READY SO IT'S TIME TO DO ALL THE THINGS!");
          const admobid = process.env.ADMOB_IDS;
          console.debug(await this.$store.dispatch('readTrackingPermission'));
          this.$store.dispatch('setAdMobIds', admobid);
          console.debug(await this.$store.dispatch('initializeAdmob'));
          console.debug(await this.$store.dispatch('prepareBanner'));
        });
      } else {
        this.$store.dispatch('disableAds');
      }
    },

    prepareCordovaInitialization() {
      console.debug('Preparing Cordova Initialization');
      document.addEventListener('deviceready', () => {
        this.doResizeScreen();
        console.debug('Device is ready! Doing the things!');
        Storage.set('uuid', device.uuid);

        if (this.$q.platform.is.android) StatusBar.backgroundColorByHexString('#0A7F01');

        // Admob
        /* (!process.env.DEV) && */ this.prepareAdMobInitialization();

        this.ready = true;
      });
    },

    prepareWebInitialization() {
      // if (!process.env.DEV) {
      //   const firebaseConfig = process.env.FIREBASE_CONFIG
      //   firebase.initializeApp(firebaseConfig)
      // }
      this.loadAdSense();
      this.ready = true;
    },

    setDarkModePreference() {
      const darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.$q.dark.set(darkMode);
    },

    doResizeScreen() {
      if (this.$q.screen.gt.xs) {
        window.screen.orientation.unlock();
      } else {
        window.screen.orientation.lock('portrait-primary');
      }
    }
  }
};
</script>
