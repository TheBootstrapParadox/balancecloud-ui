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

const label = computed(() => `Showing ${showClient.value ? 'App' : 'Server'} Updates`);
const latestClientVersion = computed(() => newStuff
  .filter(({ versionType }) => versionType === 'client')[0].version);
const filteredUpdates = computed(() => newStuff.filter(({ versionType }) => (
  [(showClient.value ? 'client' : 'server'), 'both'].includes(versionType)
)));
const md = computed(() => new MarkdownIt());

onMounted(async () => {
  const response = await api.get('/new');
  newStuff.push(...response.data);
  newStuff.unshift({
    version: 'pwa-2.5.3',
    versionType: 'client',
    updates: `Some work was done on the guts of the app, and a couple of bug fixes. Among them:
* Scrolling issues on the Transactions List have been resolved
* When entering the Transaction Name, the name should no longer appear twice
`
  });
  if ($q.platform.is.cordova) {
    appVersionNumber.value = await cordova.getAppVersion.getVersionNumber();
  } else {
    appVersionNumber.value = process.env.VERSION;
  }
});
</script>

<!-- eslint-disable vue/no-v-html -->
<template>
  <div class="page__content whats-new">
    <q-list separator bordered>
      <q-item>
        <q-toggle
          v-model="showClient"
          checked-icon="check"
          :label="label"
          unchecked-icon="clear"
        />
      </q-item>
      <q-item v-for="item in filteredUpdates" :key="`${item.version}_${item.versionType}`">
        <div style="display: block;">
          <div class="text-body2 text-bold">Version {{ item.version }}</div>
          <div class="q-pl-md" v-html="md.render(item.updates)" />
        </div>
      </q-item>
      <q-item v-if="showClient && appVersionNumber">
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
