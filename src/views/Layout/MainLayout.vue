<template>
  <q-layout view="hHh Lpr lff">
    <q-header
      elevated
    >
      <q-toolbar>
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
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="navStateOpen = !navStateOpen"
        />

        <!-- <q-space /> -->

        <q-toolbar-title>
          {{ title }}
        </q-toolbar-title>

        <!-- <q-space /> -->

        <q-btn v-for="(button,idx) in toolbar.actions" :key="idx"
          flat dense round :icon="button.icon" class="q-mr-sm"
          @click="button.clickHandler"
        />

      </q-toolbar>
    </q-header>

    <q-drawer
      v-model="navStateOpen"
      show-if-above
      :width="200"
      :breakpoint="700"
      bordered
      content-class="bg-grey-1"
    >
      <navigation />
    </q-drawer>

    <q-page-container>
      <transition>
        <router-view />
      </transition>
    </q-page-container>

  </q-layout>
</template>

<script>
  import { mapState } from 'vuex'
  
  export default {
    name: 'MainLayout',
    components: {
      Navigation: () => import('src/views/Layout/Navigation'),
    },
    data() {
      return {
        navWidth: this.isTablet ? '40%' : '70%',
        navStateOpen: false,
      }
    },
    computed: {
      ...mapState([ 'toolbar' ]),
      title() {
        return `${process.env.DEV ? 'DEV:' : ''}${this.toolbar.title}`
      },
      backArrowIcon() {
        return `arrow_back` + (this.$q.platform.is.ios ? '_ios' : '')
      },
    },
    created() {
      console.log('MainLayout created')
    },
    methods: {
      doGoBack() {
        this.$router.go(-1)
      }
    }
  }
</script>
