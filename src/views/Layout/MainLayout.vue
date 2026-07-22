<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useSyncStore } from 'src/stores/syncStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

import MainNavigation from 'src/views/Layout/MainNavigation.vue';
import useOnlineStatus from 'src/composables/useOnlineStatus';

const $router = useRouter();
const toolbarStore = useToolbarStore();
const syncStore = useSyncStore();
const keyeventsStore = useKeyeventsStore();
const $q = useQuasar();

const isNavOpen = ref(false);
const { isOnline } = useOnlineStatus();

const title = computed(
  () => `${process.env.DEV ? '' : ''}${toolbarStore.title}`
);
const isBigEnoughToShowNav = computed(() => $q.screen.width >= 700);
const isSyncing = computed(() => syncStore.isSyncing);
const backArrowIcon = computed(
  () => `arrow_back${$q.platform.is.ios ? '_ios' : ''}`
);
const navWidth = computed(() => {
  const w = $q.screen.width;
  const computedWidth = $q.screen.width > $q.screen.sizes.md / 2 ? w * 0.3 : w * 0.8;
  return Math.round(Math.round(computedWidth));
});

const doToggleNav = () => {
  const newNavOpenState = isBigEnoughToShowNav.value ? true : !isNavOpen.value;
  isNavOpen.value = newNavOpenState;
};

const doEmitKeyEvent = ($event: KeyboardEvent) => {
  const {
    isTrusted, ctrlKey, metaKey, shiftKey, target
  } = $event;
  const key = $event.key.toLowerCase();
  if ($event.altKey || $event.ctrlKey) {
    $event.preventDefault();
    $event.stopPropagation();
  }
  keyeventsStore.addKeyEvent({
    isTrusted,
    key,
    ctrlKey,
    metaKey,
    shiftKey,
    target
  } as unknown as KeyboardEvent);
};

const doGoBack = () => {
  $router.go(-1);
};

window.addEventListener('keyup', doEmitKeyEvent);

onBeforeUnmount(() => {
  window.removeEventListener('keyup', doEmitKeyEvent);
});
</script>

<template>
  <q-layout view="HHh Lpr fFf">
    <q-header elevated>
      <q-banner
        v-if="!isOnline"
        dense
        class="bg-warning text-dark text-center"
        data-cy="offline-banner"
      >
        <q-icon name="cloud_off" class="q-mr-xs" />
        You are offline – showing locally cached data
      </q-banner>

      <q-bar v-if="$q.platform.is.electron" class="q-electron-drag">
        <q-btn
          v-if="toolbarStore.isBackButtonVisible"
          flat
          dense
          round
          aria-label="Back"
          :icon="backArrowIcon"
          @click="doGoBack"
        />
        <q-btn
          v-if="!isBigEnoughToShowNav"
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="doToggleNav"
        />
        <q-toolbar-title class="non-selectable">
          {{ title }}
        </q-toolbar-title>

        <q-spinner
          v-if="isSyncing"
          color="white"
          size="1em"
          class="q-mr-sm"
          data-cy="sync-spinner"
        />

        <q-btn
          v-for="(button, idx) in toolbarStore.actions"
          :key="idx"
          flat
          dense
          round
          :icon="button.icon"
          class="q-mr-sm"
          @click="button.clickHandler"
        />
      </q-bar>

      <q-toolbar v-else>
        <q-btn
          v-if="toolbarStore.isBackButtonVisible"
          flat
          dense
          round
          aria-label="Back"
          :icon="backArrowIcon"
          @click="doGoBack"
        />
        <q-btn
          v-if="!isBigEnoughToShowNav"
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="doToggleNav"
        />
        <!-- <q-space /> -->
        <q-toolbar-title>
          {{ title }}
        </q-toolbar-title>
        <!-- <q-space /> -->

        <q-spinner
          v-if="isSyncing"
          color="white"
          size="1em"
          class="q-mr-sm"
          data-cy="sync-spinner"
        />

        <q-btn
          v-for="(button, idx) in toolbarStore.actions"
          :key="idx"
          flat
          dense
          round
          :icon="button.icon"
          class="q-mr-sm"
          @click="button.clickHandler"
        />
      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="isNavOpen"
      bordered
      show-if-above
      :width="navWidth"
      :breakpoint="699"
      :content-class="$q.dark.isActive ? '' : 'bg-grey-1'"
    >
      <main-navigation />
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>
