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
      <q-item v-for="item in filteredUpdates" :key="`${item.version}_${item.version_type}`">
        <div style="display: block;">
          <div class="text-body2 text-bold">Version {{ item.version }}</div>
          <div class="q-pl-md" v-html="md.render(item.updates)" />
        </div>
      </q-item>
      <q-item v-if="!$store.getters.isCordova">
        <div v-html="md.render(didYouKnow)" />
      </q-item>
      <q-item v-else-if="showClient && appVersionNumber">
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
<script>
import MarkdownIt from 'markdown-it';
import api from 'src/api';

export default {
  name: 'WhatsNew',
  data() {
    return {
      showClient: true,
      newStuff: [],
      appVersionNumber: null
    };
  },
  computed: {
    label() {
      return `Showing ${this.showClient ? 'App' : 'Server'} Updates`;
    },
    latestClientVersion() {
      return this.newStuff
        .filter(({ versionType }) => versionType === 'client')[0].version;
    },
    filteredUpdates() {
      return this.newStuff.filter(({ versionType }) => (
        [(this.showClient ? 'client' : 'server'), 'both'].includes(versionType)
      ));
    },
    didYouKnow() {
      return `
#### Did you know?

You can adding the app to your home screen for easy access!

* On Android, open the menu and tap "Add to Home Screen"
* On iOS, tap on the share icon and then tap "Add to Home Screen"
`;
    },
    md() {
      return new MarkdownIt();
    }
  },
  async mounted() {
    const response = await api.get('/new');
    console.debug(response);
    this.newStuff = response.data;
    if (this.$q.platform.is.cordova) {
      this.appVersionNumber = await cordova.getAppVersion.getVersionNumber();
    }
  },
  methods: {}
};
</script>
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
