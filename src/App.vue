<script setup lang="ts">
import {
  ref, watch, onMounted, onBeforeUnmount
} from 'vue';
import { useAppStore } from 'src/stores/appStore';
import { useSyncStore } from 'src/stores/syncStore';
import { useAuthStore } from 'src/stores/authStore';
import { Dark } from 'src/ui/dark';
import { Screen } from 'src/ui/screen';
import DialogHost from './components/ui/DialogHost.vue';
import LoadingBar from './components/ui/LoadingBar.vue';
import NotifyHost from './components/ui/NotifyHost.vue';
import SkeletonList from './components/SkeletonList.vue';

const appStore = useAppStore();
const syncStore = useSyncStore();
const isReady = ref(false);
const stopWatchingOtherTabs = useAuthStore().watchOtherTabs();

const doResizeScreen = () => {
  if (Screen.gt.xs) {
    window.screen.orientation?.unlock();
  } else {
    // Browsers refuse the lock outside an installed app.
    window.screen.orientation?.lock?.('portrait-primary').catch(() => {});
  }
};

const setDarkModePreference = () => {
  const darkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
  Dark.set(darkMode);
};

const initialize = () => {
  appStore.initialize()
    .then(() => {
      isReady.value = true;
    });

  setDarkModePreference();
};

const doFlushPendingOps = () => {
  syncStore.setOnlineState(true);
  syncStore.flushPendingOps();
};

const doSetOffline = () => {
  syncStore.setOnlineState(false);
};

onMounted(() => {
  window.addEventListener('online', doFlushPendingOps);
  window.addEventListener('offline', doSetOffline);
  initialize();
});

onBeforeUnmount(() => {
  window.removeEventListener('online', doFlushPendingOps);
  window.removeEventListener('offline', doSetOffline);
  stopWatchingOtherTabs();
});

watch(() => Screen.name, doResizeScreen);
</script>

<template>
  <router-view v-if="isReady" />
  <div v-else class="layout">
    <header class="app-header">
      <div class="toolbar">
        <div class="toolbar__title">
          BalanceCloud
        </div>
      </div>
    </header>
    <main class="layout__main">
      <skeleton-list />
    </main>
  </div>

  <LoadingBar />
  <NotifyHost />
  <DialogHost />
</template>
