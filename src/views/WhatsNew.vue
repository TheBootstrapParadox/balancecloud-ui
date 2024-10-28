<script setup lang="ts">
import {
  ref, reactive, computed, onMounted
} from 'vue';
import MarkdownIt from 'markdown-it';
import { useQuasar } from 'quasar';
import api from 'src/api';

type WhatsNew = {
  version: string,
  versionType: 'server' | 'client',
  updates: string
}

const $q = useQuasar();
const showClient = ref(true);
const newStuff = reactive<WhatsNew[]>([]);
const appVersionNumber = ref('');

const latestClientVersion = computed(() => newStuff
  .filter(({ versionType }) => versionType === 'client')[0].version);
const md = computed(() => new MarkdownIt());

onMounted(async () => {
  const response = await api.get('/new');
  newStuff.push(...response.data);
  appVersionNumber.value = process.env.VERSION;
});
</script>

<!-- eslint-disable vue/no-v-html -->
<template>
  <div class="page__content whats-new">
    <q-list separator bordered>
      <q-item>
        <div class="block q-py-md text-body1 ">
          If you do not see the latest updates, please try to clear your browser cache and then refresh the page.
        </div>
      </q-item>
      <q-item v-for="item in newStuff.filter(s => s.versionType == 'client')" :key="`${item.version}_${item.versionType}`">
        <div style="display: block;">
          <div class="text-body2 text-bold">Version {{ item.version }}</div>
          <div class="q-pl-md" v-html="md.render(item.updates)" />
        </div>
      </q-item>
      <q-item v-for="item in newStuff.filter(s => s.versionType == 'server')" :key="`${item.version}_${item.versionType}`">
        <div style="display: block;">
          <div class="text-body2 text-bold">Version {{ item.version }}</div>
          <div class="q-pl-md" v-html="md.render(item.updates)" />
        </div>
      </q-item>
      <q-item v-if="false && showClient && appVersionNumber">
        <div class="center">
          <span>
            Your app version is {{ appVersionNumber }}.
          </span>
          <span v-if="appVersionNumber !== latestClientVersion">
            Please check the {{
              $q.platform.is.android
                ? 'Google Play Store'
                : 'App Store'
            }} to see if the latest version is available.
          </span>
        </div>
      </q-item>
      <q-item>
        <div class="center">
          Feedback? <a href="#/app/contact">Email us</a>!
        </div>
      </q-item>
    </q-list>
  </div>
</template>

<style lang="scss">
.whats-new {
  ul {
    padding-left: 1rem;
  }

  a {
    display:inline-block;
    padding:0 0.5rem;
  }
}
</style>
