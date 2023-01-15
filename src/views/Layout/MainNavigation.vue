<template>
  <q-list dense>
    <navigation-link
      v-for="link in routes"
      :key="link.title"
      v-bind="link"
    />
    <q-item
      clickable
      ripple
      @click="$store.dispatch('logout')"
    >
      <q-item-section avatar>
        <q-icon name="logout" />
      </q-item-section>
      <q-item-section>
        <q-item-label>Sign Out</q-item-label>
      </q-item-section>
    </q-item>
    <q-item
      v-if="$q.platform.is.electron"
      clickable
      ripple
      @click="$q.electron.remote.BrowserWindow.getFocusedWindow().close()"
    >
      <q-item-section avatar>
        <q-icon name="close" />
      </q-item-section>
      <q-item-section>
        <q-item-label>Quit</q-item-label>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script>
import NavigationLink from 'src/components/NavigationLink';

export default {
  name: 'MainNavigation',
  components: {
    NavigationLink
  },
  props: {},
  data() {
    return {
      user: null
    };
  },
  computed: {
    accounts() {
      const { accounts } = this.$store.getters;
      const accountList = accounts.map((account) => ({
        title: account.name,
        link: `/app/accounts/${account.id}`,
        icon: this.getIcon(account.accountType.name)
      }));
      return accountList;
    },

    routes() {
      return [
        {
          title: 'Accounts',
          icon: 'account_balance',
          link: '/app/accounts',
          children: this.accounts,
          isExpanded: false
        },
        //*
        {
          title: "What's New?",
          icon: 'rss_feed',
          link: '/app/whats-new',
          badge: this.$q.platform.is.cordova && false
        },
        // */
        {
          title: 'Contact Us',
          icon: 'comment',
          link: '/app/contact'
        },
        {
          title: 'Settings',
          icon: 'settings',
          link: '/app/settings'
        }
      ];
    },

    latestWhatsNewAppVersion() {
      return this.$store.getters.latestWhatsNewVersionCheck;
    }
  },
  watch: {
    '$store.getters.currentUser': {
      deep: true,
      immediate: true,
      handler(v) {
        this.user = v;
      }
    }
  },
  methods: {
    getIcon(param) {
      switch (param) {
        case 'Savings':
          return 'savings';
        case 'Checking':
          return 'payments';
        case 'Credit':
          return 'payment';
        default:
          return 'bento';
      }
    }
  }
};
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
