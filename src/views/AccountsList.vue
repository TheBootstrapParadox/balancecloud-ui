<script setup lang="ts">
import {
  nextTick, onMounted, ref, watch
} from 'vue';
import { inject } from 'vue';
import { useRouter } from 'vue-router';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useAppStore } from 'src/stores/appStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

import type { Account, CurrentBalance } from 'src/types/models';

import { toCurrency } from 'src/utils/filters';
import type { Messages } from 'src/utils/messages';
import type { AxiosError } from 'axios';
import Card from 'primevue/card';
import Skeleton from 'primevue/skeleton';
import AppButton from 'src/components/ui/AppButton.vue';
import AppIcon from 'src/components/ui/AppIcon.vue';

const isReady = ref(false);
const loadFailed = ref(false);
const accountsList = ref<Account[]>([]);
const $messages = inject<Messages>('messages');
const $router = useRouter();
const accountsStore = useAccountsStore();
const appStore = useAppStore();
const keyeventsStore = useKeyeventsStore();

const getAccounts = async () => {
  try {
    accountsList.value = await accountsStore.getAccounts();
    loadFailed.value = accountsStore.loadFailed && accountsList.value.length === 0;
  } catch (error) {
    loadFailed.value = true;
    $messages.apiError(error as AxiosError);
  }
};

const shouldShowFuture = (balance: CurrentBalance) => balance.amount !== balance.futureAmount;

const shouldBeRed = (account: Account, amount: number) => {
  if (account.accountType.name === 'Credit') {
    return false;
  }
  return amount < 0;
};

const doCreateAccount = () => {
  $router.push('/app/accounts/detail/');
};

const doOpenAccountSettings = (account: Account) => {
  $router.push(`/app/accounts/detail/${account.id}`);
};

const doOpenAccount = (account: Account) => {
  $router.push(`/app/accounts/${account.id}`);
};

const doKeyAction = (event: KeyboardEvent) => {
  const { key, shiftKey } = event;
  switch (key.toLowerCase()) {
    case 'n':
      if (shiftKey) doCreateAccount();
      break;
    default: break;
  }
};

watch(
  () => keyeventsStore.keyEvents,
  (keyEvents: KeyboardEvent[]) => {
    doKeyAction(keyEvents[0]);
  },
  {
    deep: true
  }
);

onMounted(() => {
  nextTick(async () => {
    await nextTick();
    appStore.calculateAppHeaderHeight();
  });
  getAccounts()
    .then(() => {
      nextTick(() => {
        isReady.value = true;
      });
    });
});
</script>

<template>
  <div class="page accounts">

    <div v-if="isReady && accountsList.length" class="list list--bordered">
      <div
        v-for="account in accountsList"
        :key="account.id"
        v-ripple
        :data-testid="`account-${account.id}`"
        :class="['item', 'item--clickable', account.balance.amount < 0 ? 'withdrawal' : 'deposit']"
        style="height: 80px"
        role="button"
        tabindex="0"
        @click="doOpenAccount(account)"
        @keyup.enter="doOpenAccount(account)">
        <div class="item__section item__section--avatar" :data-testid="`account-settings-${account.id}`" @click.prevent.stop="doOpenAccountSettings(account)">
          <AppIcon name="settings" />
        </div>
        <div class="item__section">
          <div class="item__label item__label--body">
            {{ account.name }}
          </div>
          <div class="item__label item__label--caption">
            <span v-if="account.accountType">
              {{ account.accountType.name }}<br />
            </span>
            Available Balance:
            <span :class="shouldBeRed(account, account.balance.amount) ? 'red' : 'black'">
              {{ toCurrency(account.balance.amount) }}
            </span>
            <template v-if="shouldShowFuture(account.balance)">
              <br />
              Future Balance:
              <span :class="shouldBeRed(account, account.balance.futureAmount) ? 'red' : 'black'">
                {{ toCurrency(account.balance.futureAmount) }}
              </span>
            </template>
          </div>
        </div>
      </div>
    </div>
    <Card v-else-if="isReady && loadFailed" data-testid="accounts-load-error">
      <template #content>
        <div class="title">
          Accounts could not be loaded
        </div>
        <div class="content">
          Check your connection and try again.
        </div>
      </template>
    </Card>
    <Card v-else-if="isReady && accountsList.length == 0" data-testid="no-accounts">
      <template #content>
        <div class="title">
          No Accounts Yet
        </div>
        <div class="content">
          Why don't you begin by creating an account?
        </div>
        <AppButton
          data-testid="create-first-account"
          color="primary"
          icon="add"
          label="Create an account"
          @click="doCreateAccount"
        />
      </template>
    </Card>
    <div v-else class="list" data-testid="accounts-loading">
      <div v-for="item in [0, 1, 2, 3]" :key="item" class="item">
        <div class="item__section item__section--avatar">
          <AppIcon name="settings" />
        </div>
        <div class="item__section">
          <Skeleton class="skeleton--text" />
          <Skeleton class="skeleton--caption" />
          <Skeleton class="skeleton--caption" />
        </div>
      </div>
    </div>
    <AppButton fab icon="add" color="primary" aria-label="New account" data-testid="new-account" data-action="new-account" @click="doCreateAccount" />

  </div>
</template>

<style>
.accounts {
  .black {
    color: var(--balance-positive);
  }

  .red {
    color: var(--balance-negative);
  }
}
</style>
