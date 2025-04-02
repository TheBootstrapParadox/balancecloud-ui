<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { useStore } from 'vuex';
import { useQuasar } from 'quasar';

import MainNavigation from 'src/views/Layout/MainNavigation.vue';

const $router = useRouter();
const $store = useStore();
const $q = useQuasar();

const isNavOpen = ref(false);

const title = computed(
  () => `${process.env.DEV ? '' : ''}${$store.state.toolbar.title}`
);
const isBigEnoughToShowNav = computed(() => $q.screen.width >= 700);
const toolbar = computed(() => $store.state.toolbar);
const backArrowIcon = computed(
  () => `arrow_back${$q.platform.is.ios ? '_ios' : ''}`
);
const navWidth = computed(() => {
  const w = $q.screen.width;
  const computedWidth =
    $q.screen.width > $q.screen.sizes.md / 2 ? w * 0.3 : w * 0.8;
  return Math.round(Math.round(computedWidth));
});

const doToggleNav = () => {
  const newNavOpenState = isBigEnoughToShowNav.value ? true : !isNavOpen.value;
  isNavOpen.value = newNavOpenState;
};

const doEmitKeyEvent = ($event: KeyboardEvent) => {
  const { isTrusted, ctrlKey, metaKey, shiftKey, target } = $event;
  const key = $event.key.toLowerCase();
  if ($event.altKey || $event.ctrlKey) {
    $event.preventDefault();
    $event.stopPropagation();
  }
  $store.dispatch('addKeyEvent', {
    isTrusted,
    key,
    ctrlKey,
    metaKey,
    shiftKey,
    target
  });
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
      <q-bar v-if="$q.platform.is.electron" class="q-electron-drag">
        <q-btn
          v-if="toolbar.isBackButtonVisible"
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

        <q-btn
          v-for="(button, idx) in toolbar.actions"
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
          v-if="toolbar.isBackButtonVisible"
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

        <q-btn
          v-for="(button, idx) in toolbar.actions"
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
