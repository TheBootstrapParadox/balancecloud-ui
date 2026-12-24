<script setup lang="ts">
import {
  computed, ref, watch, onBeforeUnmount
} from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Drawer from 'primevue/drawer';
import ProgressSpinner from 'primevue/progressspinner';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useSyncStore } from 'src/stores/syncStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';
import { Platform } from 'src/ui/platform';
import { Screen } from 'src/ui/screen';

import MainNavigation from 'src/views/Layout/MainNavigation.vue';
import useOnlineStatus from 'src/composables/useOnlineStatus';
import AppButton from 'src/components/ui/AppButton.vue';
import AppIcon from 'src/components/ui/AppIcon.vue';

const $router = useRouter();
const $route = useRoute();
const toolbarStore = useToolbarStore();
const syncStore = useSyncStore();
const keyeventsStore = useKeyeventsStore();

const isNavOpen = ref(false);
const { isOnline } = useOnlineStatus();

const title = computed(() => toolbarStore.title);
const isBigEnoughToShowNav = computed(() => Screen.width >= 700);
const isSyncing = computed(() => syncStore.isSyncing);
const backArrowIcon = computed(
  () => `arrow_back${Platform.is.ios ? '_ios' : ''}`
);
const navWidth = computed(() => {
  const w = Screen.width;
  const computedWidth = w > Screen.sizes.md / 2 ? w * 0.3 : w * 0.8;
  return Math.round(computedWidth);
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

// The phone menu closes once it has taken the reader somewhere.
watch(() => $route.fullPath, () => {
  isNavOpen.value = false;
});

window.addEventListener('keyup', doEmitKeyEvent);

onBeforeUnmount(() => {
  window.removeEventListener('keyup', doEmitKeyEvent);
});
</script>

<template>
  <div class="layout">
    <header class="app-header">
      <div
        v-if="!isOnline"
        class="offline-banner"
        data-cy="offline-banner"
      >
        <AppIcon name="cloud_off" />
        You are offline – showing locally cached data
      </div>

      <div
        v-if="syncStore.stuckOpsCount > 0"
        class="offline-banner"
        data-cy="stuck-banner"
      >
        <AppIcon name="error_outline" />
        {{ syncStore.stuckOpsCount }} {{ syncStore.stuckOpsCount === 1 ? 'change' : 'changes' }}
        could not be saved.
        <router-link to="/app/settings">Review in Settings</router-link>
      </div>

      <div class="toolbar">
        <AppButton
          v-if="toolbarStore.isBackButtonVisible"
          flat
          dense
          round
          aria-label="Back"
          :icon="backArrowIcon"
          @click="doGoBack"
        />
        <AppButton
          v-if="!isBigEnoughToShowNav"
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="doToggleNav"
        />
        <div class="toolbar__title">
          {{ title }}
        </div>

        <ProgressSpinner
          v-if="isSyncing"
          class="toolbar__spinner"
          aria-label="Syncing"
          data-cy="sync-spinner"
        />

        <AppButton
          v-for="(button, idx) in toolbarStore.actions"
          :key="idx"
          flat
          dense
          round
          :icon="button.icon"
          :aria-label="button.name"
          :disabled="button.disabled"
          @click="button.clickHandler"
        />
      </div>
    </header>

    <div class="layout__body">
      <aside v-if="isBigEnoughToShowNav" class="sidebar" :style="{ width: `${navWidth}px` }">
        <main-navigation />
      </aside>
      <Drawer
        v-else
        v-model:visible="isNavOpen"
        class="nav-drawer"
        :style="{ width: `${navWidth}px` }"
        :show-close-icon="false"
        block-scroll
      >
        <template #container>
          <main-navigation />
        </template>
      </Drawer>

      <main class="layout__main">
        <router-view />
      </main>
    </div>
  </div>
</template>
