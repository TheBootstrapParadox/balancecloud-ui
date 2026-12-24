<script setup lang="ts">
import { computed } from 'vue';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useAuthStore } from 'src/stores/authStore';

import type { Account } from 'src/types/models';

import NavigationLink from 'src/components/NavigationLink.vue';
import AppIcon from 'src/components/ui/AppIcon.vue';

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
  <nav class="list">
    <navigation-link v-for="link in routes" :key="link.title" v-bind="link" />
    <div v-ripple class="item item--clickable" role="button" tabindex="0" @click="authStore.logout()" @keyup.enter="authStore.logout()">
      <div class="item__section item__section--avatar">
        <AppIcon name="logout" />
      </div>
      <div class="item__section">
        <div class="item__label">Sign Out</div>
      </div>
    </div>
  </nav>
</template>
