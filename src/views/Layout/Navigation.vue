<template>
  <v-ons-page class="navigation">
    <v-ons-row class="profile">
      Profile
    </v-ons-row>
    <v-ons-list>
      <v-ons-list-header>Navigation</v-ons-list-header>
      <v-ons-list-item 
        v-for="item in routes"
        :key="item.path"
        tappable
        modifier="chevron"
        @click="$emit('navigate',item.path)"
      >
        <div class="left">
          <i :class="['fa',item.icon]" />
        </div>
        <div class="center">
          {{ item.title }}
        </div>
      </v-ons-list-item>
      <v-ons-list-item
        :key="'logout'"
        tappable
        modifier="chevron"
        @click="$store.dispatch('logout')"
      >
        Logout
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
    return {
      routes: [
        {
           title: "Accounts",
           icon: "fa-cog",
           path: "/accounts"
        },
        {
           title: "Settings",
           icon: "fa-cog",
           path: "/settings"
        },
      ]
    }
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {
    console.log(this.$router)
  },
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
