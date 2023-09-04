<script setup>
import {
  ref, watch, onMounted, onBeforeUnmount
} from 'vue';
import { useStore } from 'vuex';
import { useQuasar } from 'quasar';
import Storage from 'src/utils/storage';
import SkeletonList from './components/SkeletonList.vue';

// import firebase from "firebase/app"
// import firebaseui from 'firebaseui'

const $q = useQuasar();
const $store = useStore();
const isReady = ref(false);

const doResizeScreen = () => {
  if ($q.screen.gt.xs) {
    window.screen.orientation.unlock();
  } else {
    window.screen.orientation.lock('portrait-primary');
  }
};

const doPauseRefresh = () => {
  console.debug('pausing');
  $store.dispatch('pauseCountdownExpiry');
};

const doResumeRefresh = () => {
  console.debug('resuming');
  $store.dispatch('fetchStoredToken');
};

const prepareAdMobInitialization = () => {
  if ($q.platform.is.cordova) {
    document.addEventListener('deviceready', async () => {
      console.warn("DEVICE IS READY SO IT'S TIME TO DO ALL THE THINGS!");
      const admobid = process.env.ADMOB_IDS;
      console.debug(await $store.dispatch('readTrackingPermission'));
      $store.dispatch('setAdMobIds', admobid);
      console.debug(await $store.dispatch('initializeAdmob'));
      console.debug(await $store.dispatch('prepareBanner'));
    });
  } else {
    $store.dispatch('disableAds');
  }
};

const prepareCordovaInitialization = () => {
  console.debug('Preparing Cordova Initialization');
  document.addEventListener('deviceready', () => {
    doResizeScreen();
    console.debug('Device is ready! Doing the things!');
    Storage.set('uuid', device.uuid);

    if ($q.platform.is.android) StatusBar.backgroundColorByHexString('#0A7F01');

    // Admob
    /* (!process.env.DEV) && */ prepareAdMobInitialization();

    isReady.value = true;
  });
};

const prepareWebInitialization = () => {
  // if (!process.env.DEV) {
  //   const firebaseConfig = process.env.FIREBASE_CONFIG
  //   firebase.initializeApp(firebaseConfig)
  // }
  // loadAdSense();
  isReady.value = true;
};

const setDarkModePreference = () => {
  const darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
  $q.dark.set(darkMode);
};

const initialize = () => {
  $store.dispatch('initialize')
    .then(() => {
      // Cordova vs non-cordova:
      if ($q.platform.is.cordova) {
        prepareCordovaInitialization();
      } else {
        prepareWebInitialization();
      }
    });

  setDarkModePreference();
};

onMounted(() => {
  // window.Quasar = $q;
  const { pause, resume } = process.env.DEVICE_APP_EVENTS;
  if (pause) {
    document.addEventListener(pause, doPauseRefresh);
  }
  if (resume) {
    document.addEventListener(resume, doResumeRefresh);
  }

  initialize();
});

onBeforeUnmount(() => {
  const { pause, resume } = process.env.DEVICE_APP_EVENTS;
  if (pause) {
    document.removeEventListener(pause, doPauseRefresh);
  }
  if (resume) {
    document.removeEventListener(resume, doResumeRefresh);
  }
});

watch(() => $q.screen.name, doResizeScreen);
</script>

<template>
  <router-view v-if="isReady" />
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

        <skeleton-list />
      </q-page>
    </q-page-container>
  </q-layout>
</template>
