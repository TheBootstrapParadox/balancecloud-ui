<template>
  <div id="q-app">
    <router-view v-if="ready" />
  </div>
</template>

<script>
import Storage from 'src/utils/storage'

import firebase from 'firebase/app'
// import firebaseui from 'firebaseui'

export default {
  name: 'App',
  data() {
    return {
      ready: false
    }
  },
  created() {
    console.log('created')
    this.$store.dispatch('initialize')

    // Cordova vs non-cordova:
    if (this.$q.platform.is.cordova) {
      this.prepareCordovaInitialization()
    } else {
      this.prepareWebInitialization()
    }
  },
  mounted() {
    console.log('mounted')
    // Admob
    this.prepareAdMobInitialization()
  },
  methods: {
    prepareAdMobInitialization() {
      if (this.$q.platform.is.cordova) {
        document.addEventListener('deviceready', async () => {
          // console.log(`Setting up AdMob`)
          let admobid = process.env.ADMOB_IDS;

          this.$store.dispatch('setAdMobIds', admobid)

          // await this.$store.dispatch('createBanner', { position:AdMob.AD_POSITION.BOTTOM_CENTER, autoShow: false })
          // this.$store.dispatch('prepareInterstitial', { autoShow: false})
        })
      } else {
        this.$store.dispatch('disableAds')
      }
    },

    prepareCordovaInitialization() {
      document.addEventListener('deviceready', () => {
        Storage.set('uuid',device.uuid)

        if (this.$q.platform.is.android) StatusBar.backgroundColorByHexString("#0A7F01")
        if (!this.$q.platform.is.ipad) screen.orientation.lock('portrait-primary')
        
        this.ready = true
      })
    },

    prepareWebInitialization() {
      if (!process.env.DEV) {
        const firebaseConfig = process.env.FIREBASE_CONFIG
        firebase.initializeApp(firebaseConfig)
      }
      this.ready = true
    },

    // askToExitApp() {
    //   this.$messages.confirm({
    //     message: "Are you sure you want to exit the app?"
    //   })
    //   .then((responseIndex) => {
    //     if (responseIndex) {
    //       navigator.app.exitApp()
    //     }
    //   })
    // }
  }
}
</script>
