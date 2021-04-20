<template>
  <v-ons-page class="navigation">
    <v-ons-row :class="['profile-section', false ? 'user' : null]">
      <div
        v-if="false"
        class="avatar"
      >
        {{ user.name | initials }}
      </div>
    </v-ons-row>
    <v-ons-list ref="nav">
      <v-ons-list-header>Navigation</v-ons-list-header>
      <template v-for="item in routes">
        <v-ons-list-item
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
        <template v-if="item.children">
          <v-ons-list-item
            v-for="child in item.children"
            :key="child.path"
            tappable
            modifier="chevron"
            @click.stop.prevent="$emit('navigate',child.path)"
          >
            <div class="left inset">
              <v-ons-icon
                :icon="child.icon"
              />
            </div>
            <div class="center">
              {{ child.title }}
            </div>
          </v-ons-list-item>
        </template>

      </template>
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
    }
  },
  computed: {
    accounts() {
      const accounts = this.$store.getters.accounts
      let accountList = accounts.map(account => {
        return {
          title: account.name,
          path: `/accounts/${account.id}`,
          icon: this.getIcon(account.accountType.name)
        }
      })
      return accountList
    },

    routes() {
      return [
        {
          title: "Accounts",
          icon: "fa-cube",
          mdIcon: "md-receipt",
          path: "/accounts",
          children: this.accounts,
          isExpanded: false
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
          title: "Contact Us",
          icon: "fa-comment",
          path: "/contact"
        },
        {
          title: "Settings",
          icon: "fa-cog",
          mdIcon: "md-settings",
          path: "/settings"
        },
      ]
    }
  },
  watch: {
    '$store.getters.currentUser': {
      deep: true,
      immediate:true,
      handler(v) {
        this.user = v
      }
    }
  },
  methods: {
    getIcon(param) {
      switch (param) {
        case 'Savings':
          return 'fa-dollar-sign'
          break
        case 'Checking':
          return 'fa-money-check'
          break
        case 'Credit':
          return 'fa-credit-card'
          break
        default:
          return 'fa-cube'
      }
    }
  }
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
  .list {
    .inset {
      padding-left: 2rem;
    }
  }
}
</style>
