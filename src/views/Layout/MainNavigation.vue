<script setup lang="ts">
import { computed } from 'vue';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useAuthStore } from 'src/stores/authStore';

import type { Account } from 'src/types/models';

import NavigationLink from 'src/components/NavigationLink.vue';

const accountsStore = useAccountsStore();
const authStore = useAuthStore();

const getIcon = (param: string) => {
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
};

const accounts = computed(() => {
  const results = <Account[]>accountsStore.accounts;
  const accountList = results.map((account) => (account ? {
    title: account.name,
    link: `/app/accounts/${account.id}`,
    icon: getIcon(account.accountType.name)
  } : null)).filter(Boolean);
  return accountList;
});

const routes = computed(() => [
  {
    title: 'Accounts',
    icon: 'account_balance',
    link: '/app/accounts',
    children: accounts.value,
    isExpanded: false
  },
  // {
  //   title: "What's New?",
  //   icon: 'rss_feed',
  //   link: '/app/whats-new',
  //   badge: $q.platform.is.cordova && false
  // },
  {
    title: 'Recurring Transactions',
    icon: 'event_repeat',
    link: '/app/recurring-transactions'
  },
  {
    title: 'Settings',
    icon: 'settings',
    link: '/app/settings'
  },
  {
    title: 'Contact Us',
    icon: 'comment',
    link: '/app/contact'
  }
]);
</script>

<template>
  <q-list>
    <navigation-link v-for="link in routes" :key="link.title" v-bind="link" />
    <q-item clickable ripple @click="authStore.logout()">
      <q-item-section avatar>
        <q-icon name="logout" />
      </q-item-section>
      <q-item-section>
        <q-item-label>Sign Out</q-item-label>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<style lang="scss">
.navigation {
  .profile-section {
    background-color: rgba(0, 0, 0, 0.1);

    &.user {
      height: 250px;

      .avatar {
        width: 250px;
        height: 250px;
        background-color: rgba(00, 40, 00, 1);
        border-radius: 50%;
        color: rgba(0, 255, 0, 1);
        font-size: 80px;
        line-height: 250px;
        text-align: center;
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
