<template>
  <v-ons-page class="navigation">
    <v-ons-row class="profile">
      Profile
    </v-ons-row>
    <v-ons-list>
      <v-ons-list-header>Navigation</v-ons-list-header>
      <v-ons-list-item
        @click="$emit('navigate',item.id)"
        tappable
        modifier="chevron"
      >
        <span>Accounts</span>
      </v-ons-list-item>
      <v-ons-list-item
        @click="$emit('navigate',item.id)"
        tappable
        modifier="chevron"
      >
        <span>Settings</span>
      </v-ons-list-item>
    </v-ons-list>
  </v-ons-page>
</template>

<script>
export default {
  name: 'Navigation',
  components: {},
  props: {},
  data() {
    return {}
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
.navigation {
  .profile {
    height: 250px;
    background-color: rgba(0,0,0,0.1);
  }
}
</style>
