<template>
  <v-ons-page class="navigation">
    <v-ons-row :class="['profile-section', false ? 'user' : null]">
      <div
        v-if="false"
        class="avatar"
      >
        {{ user.user.name | initials }}
      </div>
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
          <v-ons-icon
            :icon="`${item.icon}, material:${item.mdIcon || item.icon}`"
          />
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
        Sign out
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
      user: null,
      routes: [
        {
          title: "Accounts",
          icon: "fa-cube",
          mdIcon: "md-receipt",
          path: "/accounts"
        },
/*
        {
          title: "What's New?",
          icon: "fa-rss",
          mdIcon: "md-rss",
          path: "/whats-new"
        },
// */
        {
          title: "Settings",
          icon: "fa-cog",
          mdIcon: "md-settings",
          path: "/settings"
        },
      ]
    }
  },
  computed: {},
  watch: {
    '$store.getters.currentUser': {
      deep: true,
      immediate:true,
      handler(v) {
        this.user = v
      }
    },
  },
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
.navigation {
  .profile-section {
    background-color: rgba(0,0,0,0.1);

    &.user {
      height: 250px;

      .avatar {
        width:250px;
        height:250px;
        background-color:rgba(00,40,00,1);
        border-radius:50%;
        color:rgba(0,255,0,1);
        font-size:80px;
        line-height:250px;
        text-align:center;
      }
    }
  }
}
</style>
