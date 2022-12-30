<template>
  <q-layout view="HHh Lpr fFf">
    <q-header
      elevated
    >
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
        <q-toolbar-title>
          {{ title }}
        </q-toolbar-title>

        <q-btn
v-for="(button,idx) in toolbar.actions" :key="idx"
          flat dense round :icon="button.icon" class="q-mr-sm"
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
v-for="(button,idx) in toolbar.actions" :key="idx"
          flat dense round :icon="button.icon" class="q-mr-sm"
          @click="button.clickHandler"
        />

      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="isNavOpen"
      bordered
      show-if-above
      :width="navWidth"
      :breakpoint="600"
      :content-class="$q.dark.isActive?'':'bg-grey-1'"
    >
      <main-navigation />
    </q-drawer>

    <q-page-container>
      <router-view />
    </q-page-container>

  </q-layout>
</template>

<script>
import { mapState } from 'vuex';

export default {
  name: 'MainLayout',
  components: {
    MainNavigation: () => import('src/views/Layout/MainNavigation'),
  },
  data() {
    return {
      isNavOpen: false,
    };
  },
  computed: {
    ...mapState(['toolbar']),
    title() {
      return `${process.env.DEV ? 'DEV:' : ''}${this.toolbar.title}`;
    },
    backArrowIcon() {
      return `arrow_back${this.$q.platform.is.ios ? '_ios' : ''}`;
    },
    navWidth() {
      const w = this.$q.screen.width;
      const computedWidth = (this.$q.screen.width > this.$q.screen.sizes.md / 2)
        ? (w * 0.3)
        : (w * 0.8);
      return Math.round(Math.round(computedWidth));
    },
    isBigEnoughToShowNav() {
      return this.$q.screen.width >= 600;
    },
  },
  watch: {
    '$q.screen.width': function (w) {
      if (w >= this.$q.screen.sizes.sm) this.isNavOpen = true;
    },
    // eslint-disable-next-line no-unused-vars
    '$store.getters.latestKey': function (key) {
      // console.debug(key)
    },
  },
  created() {
    if (this.$q.screen.width >= this.$q.screen.sizes.md) this.isNavOpen = true;
    window.addEventListener('keyup', this.doEmitKeyEvent);
  },
  beforeDestroy() {
    window.removeEventListener('keyup', this.doEmitKeyEvent);
  },
  methods: {
    doToggleNav() {
      const newNavOpenState = this.isBigEnoughToShowNav ? true : !this.isNavOpen;
      this.isNavOpen = newNavOpenState;
    },

    doEmitKeyEvent($event) {
      const {
        isTrusted, ctrlKey, metaKey, shiftKey, target,
      } = $event;
      const key = $event.key.toLowerCase();
      this.$store.dispatch('addKeyEvent', {
        isTrusted,
        key,
        ctrlKey,
        metaKey,
        shiftKey,
        target,
      });
    },

    doGoBack() {
      this.$router.go(-1);
    },
  },
};
</script>
