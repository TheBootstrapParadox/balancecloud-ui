<template>
  <div class="page__content whats-new">
    <v-ons-list>
      <v-ons-list-header>
        What's new?
      </v-ons-list-header>
      <v-ons-list-item v-for="item in newStuff" :key="`${item.version}_${item.version_type}`">
        <div style="display: block;">
          <h2>Version {{ item.version }}</h2>
          <span v-html="md.render(item.updates)" />
        </div>
      </v-ons-list-item>
      <v-ons-list-item v-if="!$store.getters.isCordova">
        <span v-html="md.render(didYouKnow)" />
      </v-ons-list-item>
      <v-ons-list-item>
        <div class="center">
          Feedback? <a href="mailto:info@bspdx.com?subject=BalanceCloud">Email us</a>!
        </div>
      </v-ons-list-item>
    </v-ons-list>
  </div>
</template>
<script>
import MarkdownIt from "markdown-it";
import api from '@/api'
import moment from 'moment'

export default {
  name: "WhatsNew",
  data() {
    return {
      newStuff: ""
    };
  },
  computed: {
    didYouKnow() {
      return `
### Did you know?

You can adding the app to your home screen for easy access!

* On Android, open the menu and tap "Add to Home Screen"
* On iOS, tap on the share icon and then tap "Add to Home Screen"
`;
    },
    md() {
      return new MarkdownIt;
    }
  },
  async mounted(){
    const response = await api.get('/new')
    console.log(response)
    this.newStuff = response.data
  },
  methods:{}
}
</script>
<style lang="scss">
.whats-new {
  ul {
    padding-left: 1rem;
  }

  a {
    display:inline-block;
    padding:0 1rem;
  }
}
</style>
