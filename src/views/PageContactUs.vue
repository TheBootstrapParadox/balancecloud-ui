<template>
  <q-layout>
    <q-bar
      v-if="$q.platform.is.electron"
      class="q-electron-drag bg-white color-primary"
    >
      <q-btn
        flat
        icon="close"
        @click="$q.electron.remote.BrowserWindow.getFocusedWindow().close()"
      />
    </q-bar>
    <q-page-container>
      <contact-us :no-layout="true" />
    </q-page-container>
  </q-layout>
</template>

<script>
export default {
  name: 'PageContactUs',
  components: {
    ContactUs: () => import('src/views/ContactUs'),
  },
};
</script>
