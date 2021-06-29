<template>
  <router-view id="q-app" v-if="ready" />
</template>

<script>
import Storage from "src/utils/storage"
import firebase from "firebase/app"
// import firebaseui from 'firebaseui'

export default {
  name: "App",
  data() {
    return {
      ready: false,
    }
  },
  created() {
    this.$store.dispatch("initialize")

    // Cordova vs non-cordova:
    if (this.$q.platform.is.cordova) {
      this.prepareCordovaInitialization()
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
      if (this.$q.platform.is.cordova) {
        document.addEventListener("deviceready", async () => {


          console.warn("DEVICE IS READY SO IT'S TIME TO DO ALL THE THINGS!")
          const admobid = process.env.ADMOB_IDS
          console.log(await this.$store.dispatch('readTrackingPermission'))
          this.$store.dispatch("setAdMobIds", admobid)
          console.log(await this.$store.dispatch("initializeAdmob"))
          console.log(await this.$store.dispatch("prepareBanner"))
        })
      } else {
        this.$store.dispatch("disableAds")
      }
    },

    prepareCordovaInitialization() {
      document.addEventListener("deviceready", () => {
        Storage.set("uuid", device.uuid)

        if (this.$q.platform.is.android)
          StatusBar.backgroundColorByHexString("#0A7F01")
        if (!this.$q.platform.is.ipad)
          screen.orientation.lock("portrait-primary")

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
  },
}
</script>
