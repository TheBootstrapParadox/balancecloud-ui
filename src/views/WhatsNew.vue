<script setup lang="ts">
import {
  ref, reactive, computed, onMounted
} from 'vue';
import MarkdownIt from 'markdown-it';
import { Platform } from 'src/ui/platform';
import api from 'src/api';

type WhatsNew = {
  version: string,
  versionType: 'server' | 'client',
  updates: string
}

const showClient = ref(true);
const newStuff = reactive<WhatsNew[]>([]);
const appVersionNumber = ref('');
const loadFailed = ref(false);

const latestClientVersion = computed(() => newStuff
  .filter(({ versionType }) => versionType === 'client')[0].version);
const md = computed(() => new MarkdownIt());

onMounted(async () => {
  try {
    const response = await api.get('/new');
    newStuff.push(...response.data);
    appVersionNumber.value = import.meta.env.VITE_VERSION;
  } catch {
    loadFailed.value = true;
  }
});
</script>

<!-- eslint-disable vue/no-v-html -->
<template>
  <div class="page whats-new">
    <div class="list list--bordered">
      <div class="item">
        <div class="item__section item__label--body">
          If you do not see the latest updates, please try to clear your browser cache and then refresh the page.
        </div>
      </div>
      <div v-if="loadFailed" class="item">
        <div class="item__section">
          The release list could not be loaded. Check your connection and try again.
        </div>
      </div>
      <div v-for="item in newStuff.filter(s => s.versionType == 'client')" :key="`${item.version}_${item.versionType}`" class="item">
        <div class="item__section">
          <div class="text-bold">Version {{ item.version }}</div>
          <div class="indented" v-html="md.render(item.updates)" />
        </div>
      </div>
      <div v-for="item in newStuff.filter(s => s.versionType == 'server')" :key="`${item.version}_${item.versionType}`" class="item">
        <div class="item__section">
          <div class="text-bold">Version {{ item.version }}</div>
          <div class="indented" v-html="md.render(item.updates)" />
        </div>
      </div>
      <div v-if="false && showClient && appVersionNumber" class="item">
        <div class="item__section">
          <span>
            Your app version is {{ appVersionNumber }}.
          </span>
          <span v-if="appVersionNumber !== latestClientVersion">
            Please check the {{
              Platform.is.android
                ? 'Google Play Store'
                : 'App Store'
            }} to see if the latest version is available.
          </span>
        </div>
      </div>
      <div class="item">
        <div>
          Feedback? <a href="#/app/contact">Email us</a>!
        </div>
      </div>
    </div>
  </div>
</template>

<style>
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
