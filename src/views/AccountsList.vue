<script setup lang="ts">
import {
  nextTick, onBeforeUnmount, onMounted, ref, watch
} from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';

import type { Account, CurrentBalance } from 'src/types/models';

import { toCurrency } from 'src/utils/filters';

const isReady = ref(false);
const accountsList = ref<Account[]>([]);
const $router = useRouter();
const $store = useStore();
const $q = useQuasar();

let bannerTimer: Date = new Date();

const showBanner = (force = false) => {
  if (force || bannerTimer.valueOf() + (1000 * 60) < new Date().valueOf()) {
    if ($q.platform.is.cordova) {
      $store.dispatch('showBanner');
    }
    bannerTimer = new Date();
  }
};

const getAccounts = async () => {
  const accounts = await $store.dispatch('getAccounts');
  accountsList.value = accounts;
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
  () => $store.getters.keyEvents,
  (keyEvents: KeyboardEvent[]) => {
    doKeyAction(keyEvents[0]);
  },
  {
    deep: true
  }
);

onMounted(() => {
  if (window.history.length > 3) showBanner(true);
  nextTick(async () => {
    await nextTick();
    $store.dispatch('calculateAppHeaderHeight');
  });
  getAccounts()
    .then(() => {
      nextTick(() => {
        isReady.value = true;
      });
    });
});

onBeforeUnmount(() => {
  // Hide Banner
  if ($store.getters.isCordova) {
    try {
      $store.dispatch('hideBanner');
    } catch (error) {
      console.error(error);
    }
  }
});
</script>

<template>
  <q-page class="accounts">

    <q-list v-if="isReady && accountsList.length" bordered separator dense>
      <q-item
        v-for="account in accountsList"
        :key="account.id"
        v-ripple
        clickable
        :class="[account.balance.amount < 0 ? 'withdrawal' : 'deposit']"
        style="height: 80px"
        @click="doOpenAccount(account)">
        <q-item-section avatar @click.prevent.stop="doOpenAccountSettings(account)">
          <q-icon name="settings" />
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-body1">
            {{ account.name }}
          </q-item-label>
          <q-item-label caption>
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
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-list>
    <q-card v-else-if="isReady && accountsList.length == 0">
      <div class="title">
        No Accounts Yet
      </div>
      <div class="content">
        Why don't you begin by creating an account?
      </div>
    </q-card>
    <q-list v-else separator dense>
      <q-item v-for="item in [0, 1, 2, 3]" :key="item">
        <q-item-section avatar>
          <q-icon name="settings" />
        </q-item-section>
        <q-item-section>
          <q-item-label>
            <q-skeleton type="text" />
          </q-item-label>
          <q-item-label caption>
            <span>
              <q-skeleton type="text" />
            </span>
            <span>
              <q-skeleton type="text" />
            </span>
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-list>
    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn fab icon="add" color="primary" data-action="new-account" @click="doCreateAccount" />
    </q-page-sticky>

  </q-page>
</template>

<style lang="scss">
.accounts {
  .black {
    color: var(--balance-positive);
  }

  .red {
    color: var(--balance-negative);
  }
}
</style>
