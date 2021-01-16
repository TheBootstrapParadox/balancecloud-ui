<template>
    <router-view
      v-if="ready"
      id="balance-app"
    />
    <div
      v-else
      class="loader"
    >
      <grid-loader />
    </div>
</template>

<script>
import Storage from '@/utils/storage'

import firebase from 'firebase/app'
import firebaseui from 'firebaseui'

export default {
  name: 'App',
  data() {
    return {
      ready: false
    }
  },
  created() {
    // https://vue-spinners.saeris.io/

    this.$store.dispatch('initialize')

    // Cordova vs non-cordova:
    if (this.$store.getters.isCordova) {
      this.prepareCordovaIntialization()
    } else {
      this.prepareWebInitialization()
    }
  },
  mounted() {
    // Admob
    this.prepareAdMobInitialization()
  },
  methods: {
    prepareAdMobInitialization() {
      if (this.$store.getters.isCordova) {
        document.addEventListener('deviceready', async () => {
          console.log(`Setting up AdMob`)
          let admobid = {};
          // Android main is ca-app-pub-0429292532295045~3614871837
          // iOS main is ca-app-pub-0429292532295045~6279142744
          if( /(android)/i.test(navigator.userAgent) ) { // for android & amazon-fireos
            admobid = {
              banner: 'ca-app-pub-0429292532295045/4496902183',
              interstitial: 'ca-app-pub-0429292532295045/5618412169',
              reward: 'ca-app-pub-0429292532295045/4508510473'
            }
          } else if(/(ipod|iphone|ipad)/i.test(navigator.userAgent)) { // for ios
            admobid = {
              banner: 'ca-app-pub-0429292532295045/1594804037',
              interstitial: 'ca-app-pub-0429292532295045/7779926676',
              reward: 'ca-app-pub-0429292532295045/3673160709'
            }
          }
          document.addEventListener('onAdLoaded', (a) => { console.log("An ad has been loaded." + JSON.stringify(a)) })
          document.addEventListener('onAdFailLoad', (a) => { console.log("An ad has failed to load." + JSON.stringify(a)) })
          document.addEventListener('onAdPresent', (a) => { console.log("An ad has been presented." + JSON.stringify(a)) })
          document.addEventListener('onAdDismiss', (a) => { console.log("An ad has been dismissed." + JSON.stringify(a)) })
          document.addEventListener('onAdLeaveApp', (a) => { console.log("An ad has caused the user to leave the app!" + JSON.stringify(a)) })

          this.$store.dispatch('setAdMobIds', admobid)

          await this.$store.dispatch('createBanner', { position:AdMob.AD_POSITION.BOTTOM_CENTER, autoShow: false })
          // this.$store.dispatch('prepareInterstitial', { autoShow: false})
        })
      } else {
        console.log(`Not a Cordova-based app. Disabling ads`)
        this.$store.dispatch('disableAds')
      }
    },

    prepareCordovaInitialization() {
      document.addEventListener('deviceready', () => {
        window.$ons = this.$ons
        this.$ons.ready(() => {
          Storage.set('uuid',device.uuid)

          if (this.$ons.platform.isAndroid()) {
            StatusBar.backgroundColorByHexString("#0A7F01")
            let currentPath;
            $ons.setDefaultDeviceBackButtonListener((gestureEvent) => {
              const newPath = this.$router.currentRoute.path
              if (newPath == currentPath) {
                this.askToExitApp()
              } else {
                this.$router.back()
                currentPath = newPath
              }
            })
          } else if (this.$ons.platform.isIPhoneX()) {
            document.documentElement.setAttribute('onsflag-iphonex-portrait', '')
          }

          if (!this.$ons.platform.isAndroidTablet() && !this.$ons.platform.isIPad()) {
            screen.orientation.lock('portrait-primary')
          }
          this.ready = true
        })
      })
    },

    prepareWebInitialization() {
      if (process.env.NODE_ENV === 'development') window.$ons = this.$ons
      var firebaseConfig = {
        apiKey: "AIzaSyDuyj6yp6Tq5ng50P1VApogO_ZCNKC-yxQ",
        authDomain: "balance-your-checkbook.firebaseapp.com",
        databaseURL: "https://balance-your-checkbook.firebaseio.com",
        projectId: "balance-your-checkbook",
        storageBucket: "balance-your-checkbook.appspot.com",
        messagingSenderId: "650692486659",
        appId: "1:650692486659:web:98aa60a31ba09d59371036"
      }
      firebase.initializeApp(firebaseConfig)
      this.ready = true
    },

    askToExitApp() {
      this.$ons.notification.confirm({
        message: "Are you sure you want to exit the app?"
      })
      .then((responseIndex) => {
        if (responseIndex == 1) {
          navigator.app.exitApp()
        }
      })
    }
  },
};
</script>

<style lang="scss">
@import '@/styles/balance.scss';
</style>
