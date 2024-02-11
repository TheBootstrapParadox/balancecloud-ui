<script setup lang="ts">
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
  onBeforeMount
} from 'vue';
import { useStore } from 'vuex';
import { useRouter, useRoute, RouteLocationNormalizedLoaded } from 'vue-router';
import {
  dom, QInfiniteScroll, QPage, QScrollArea
} from 'quasar';
import { DateTime } from 'luxon';

import api from 'src/api';
import Storage from 'src/utils/storage';

import useStylePage from 'src/composables/useStylePage';

import SkeletonList from 'src/components/SkeletonList.vue';
import StartingBalance from 'src/components/StartingBalance.vue';
import CurrentBalance from 'src/components/CurrentBalance.vue';
import TransactionListItem from 'src/components/TransactionListItem.vue';
import TransactionsFilter from 'src/components/TransactionsFilter.vue';
import { Account, Transaction, Uuid } from 'src/types/models';
import { FilterQueryData, FilterData } from 'src/types/filter-data';

// TYPE DEFINITIONS

interface TransactionsList {
  transactions: Transaction[];
  count: number;
}

// INJECTIONS
const $store = useStore();
const $router = useRouter();
const $route = useRoute();

const { height } = dom;
const { stylePage, pageHeight } = useStylePage();

// PROPS / EMITS

// VM VARIABLES
const root = ref<typeof QPage>(null);
const currentBalance = ref<typeof CurrentBalance>(null);
const transactionsFilter = ref<typeof TransactionsFilter>(null);
const infiniteScroller = ref<typeof QInfiniteScroll>(null);
const scrollArea = ref<typeof QScrollArea>(null);

const doingLoad = ref<boolean>(false);
const account = ref<Account>(null);
const transactionsList = reactive<TransactionsList>({
  transactions: [],
  count: 0
});
const filters = ref<FilterData>({
  name: null,
  showCleared: false,
  showFuture: true,
  daysBack: 0,
  minDate: null,
  maxDate: null
});
const cleanFilters = ref<FilterData>(null);
const filterVisible = ref<boolean>(false);
const paging = reactive<{ take: number; skip: number }>({
  take: 25,
  skip: 0
});

const isReady = computed(() => !!account.value);
// const shouldShowRewardLink = computed(
//   () => $store.getters.rewardExpired
//     && ($q.platform.is.cordova || process.env.NODE_ENV === 'development')
// );
const currentBalanceHeight = computed(() => (!account.value || !currentBalance.value
  ? 0
  : currentBalance.value.root?.offsetHeight ?? 0));
const transactions = computed(() => transactionsList?.transactions ?? []);
const accountId = computed(() => $route.params.accountId);

watch(
  () => root.value,
  (r) => {
    const viewHeight = r ? height(r.$el) : 0;
    const transactionHeight = 70;
    paging.take = Math.floor((viewHeight / transactionHeight) * 2);
  }
);

watch(
  () => $store.getters.latestKey,
  (keyEvent) => {
    doKeyAction(keyEvent);
  }
);

watch(
  () => $route,
  (to: RouteLocationNormalizedLoaded, from: RouteLocationNormalizedLoaded) => {
    if (from.name === to.name) refreshPage(true);
  },
  { deep: true }
);

watch(
  () => filters.value,
  (f) => {
    Storage.setJSON('accountTransactionsFilters', f);
  },
  { deep: true }
);

// EVENT HANDLERS

const doFetchMoreTransactions = async (
  index: number,
  done: (stop?: boolean) => void
): Promise<void> => {
  if (!index || !account.value) return done();
  if (transactionsList.transactions.length < paging.take) return done();

  paging.skip++;
  const queryFilter = parseFilters();
  const accountTransactions = await $store.dispatch('getAccountTransactions', {
    accountId: account.value.id,
    params: queryFilter
  });
  transactionsList.transactions.push(...accountTransactions.transactions);
  return done(accountTransactions.count < paging.take);
};

const doRefreshPage = (done: () => void) => {
  refreshPage(true).then(() => {
    done();
  });
};

const doRefreshAccount = () => {
  getAccountBalance();
  // this.refreshPage(false)
};

const doKeyAction = (evt: KeyboardEvent) => {
  const {
    key, shiftKey, metaKey, altKey
  } = evt;
  if (!filterVisible.value) {
    if (shiftKey) {
      switch (key) {
        case 'n':
          doOpenTransaction(null);
          break;
        case '?':
          break;
        default:
          break;
      }
    }
    if (!shiftKey && !metaKey && !altKey) {
      switch (key) {
        case '/':
          doToggleFilterTransactions();
          break;
        default:
          break;
      }
    }
  } else {
    switch (key) {
      case 'enter':
        doApplyFilters(transactionsFilter.value.filterData);
        break;
      default:
        break;
    }
  }
};

// const doOpenRewardView = () => {
//   $router.push('/app/reward');
// };

const doOpenTransaction = (id: string) => {
  if (id) {
    $router.push(`/app/accounts/${accountId.value}/transactions/${id}`);
  } else {
    $router.push(`/app/accounts/${accountId.value}/transactions/`);
  }
};

const doClearTransaction = async (id: string) => {
  try {
    const transaction = transactionsList.transactions.find(
      // eslint-disable-next-line no-shadow
      (transaction) => transaction.id === id
    );
    transaction.cleared = !transaction.cleared;
    await api.put(`/transactions/${transaction.id}`, transaction);
    if (!filters.value.showCleared) {
      transactionsList.transactions.splice(
        transactionsList.transactions.findIndex(
          (t: Transaction) => t.id === id
        ),
        1
      );
    }
    doRefreshAccount();
  } catch (e) {
    //
  }
};

const doDeleteTransaction = async (id: Uuid) => {
  try {
    const transaction = transactionsList.transactions.filter(
      (singleTransaction: Transaction) => singleTransaction.id === id
    )[0];
    transaction.cleared = !transaction.cleared;
    await api.delete(`/transactions/${transaction.id}`);
    transactionsList.transactions.splice(
      transactionsList.transactions.findIndex(
        (singleTransaction: Transaction) => singleTransaction.id === id
      ),
      1
    );
    doRefreshAccount();
  } catch (e) {
    //
  }
};

const doOpenTimeline = () => {
  $router.push(`/app/accounts/${accountId.value}/totals`);
};

const doToggleFilterTransactions = () => {
  if (!filterVisible.value) {
    cleanFilters.value = { ...filters.value };
    delete filters.value.minDate;
    delete filters.value.maxDate;
    filterVisible.value = true;
  } else {
    doCancelTransactionFilter(true);
  }
};

const doRemoveTransactionNameFilter = () => {
  filters.value.name = null;
  doApplyFilters(filters.value);
};

const doApplyFilters = (newFilters: FilterData) => {
  Storage.setJSON('accountTransactionsFilters', filters);
  filters.value = newFilters;
  filterVisible.value = false;
  paging.skip = 0;
  scrollArea.value.setScrollPosition('vertical', 120);
  setTimeout(() => {
    getTransactions(true);
    if (infiniteScroller.value) {
      infiniteScroller.value.resume();
      infiniteScroller.value.reset();
    }
  }, 60);
};

const doCancelTransactionFilter = (cancelled: boolean) => {
  if (cancelled) filters.value = cleanFilters.value;
  filterVisible.value = false;
};

// OTHER FUNCTIONS

const refreshPage = async (resetSkip = true) => {
  // Add these up front in case the account's already been fetched this session
  // TODO: Fix duplication of work
  account.value = $store.getters.accounts.find(
    (a: { id: string | string[] }) => a.id === accountId.value
  );
  if (account.value) {
    Object.assign(
      transactionsList,
      $store.getters.transactions(account.value.id)
    );
  }

  await getAccount(true);
  if (account.value) {
    $store.dispatch('setToolbarTitle', account.value.name);
    if (resetSkip) paging.skip = 0;
    Object.assign(
      transactionsList,
      $store.getters.transactions(account.value.id)
    );
    await getAccountBalance();
    await getTransactions();
  }
};

const loadFilters = () => {
  const storedFilters: FilterData = Storage.getJSON('accountTransactionsFilters');
  if (storedFilters) {
    filters.value = storedFilters;
  }
};

const parseFilters = () => {
  const queryFilter: FilterQueryData = {
    name: '',
    daysBack: 0,
    showCleared: false,
    showFuture: false,
    minDate: null,
    maxDate: null,
    skip: 0,
    take: 0
  };
  if (filters.value) {
    if (filters.value.showCleared != null) queryFilter.showCleared = filters.value.showCleared;
    if (filters.value.daysBack && !filters.value.minDate) {
      queryFilter.minDate = DateTime.utc()
        .minus({ days: filters.value.daysBack })
        .toString();
    }
    if (!filters.value.showFuture) queryFilter.maxDate = DateTime.utc().toString();
    if (filters.value.name) queryFilter.name = filters.value.name;
    if (paging.skip > 0) {
      queryFilter.skip = paging.skip * paging.take;
    }
    queryFilter.take = paging.take;
  }
  return queryFilter;
};

const getAccount = async (force: boolean) => {
  try {
    await $store.dispatch('getAccounts', force);
    account.value = $store.getters.accounts.find(
      (a: Account) => a.id === accountId.value
    );
    if (!account.value) {
      $router.go(-1);
    } else {
      await nextTick();
      const { startingBalance } = account.value;
      if (startingBalance === null) {
        console.warn('no starting balance was recorded!');
      }
    }
  } catch (error) {
    //
  }
};

const getAccountBalance = async () => {
  const balanceData = await $store.dispatch(
    'getAccountBalance',
    accountId.value
  );
  account.value.balance = balanceData;
};

const getTransactions = async (doLoad?: boolean) => {
  if (doLoad) {
    doingLoad.value = true;
  }
  const queryFilter = parseFilters();
  const accountTransactions = await $store.dispatch('getAccountTransactions', {
    accountId: account.value.id,
    params: queryFilter
  });
  Object.assign(transactionsList, accountTransactions);
  if (doLoad) {
    doingLoad.value = false;
  }
};

// INITIALIZATION / LIFECYCLE HOOKS
onBeforeMount(() => {
  loadFilters();
  refreshPage();
});
onMounted(() => {
  $store.dispatch('addToolbarActionButton', {
    button: {
      name: 'TransactionsTotals',
      icon: 'timeline',
      dataButtonType: 'toolbar-timeline-button',
      clickHandler: doOpenTimeline
    },
    end: true
  });
  $store.dispatch('addToolbarActionButton', {
    button: {
      name: 'TransactionsFilter',
      icon: 'filter_alt',
      dataButtonType: 'toolbar-filter-button',
      clickHandler: doToggleFilterTransactions
    },
    end: true
  });

  try {
    if ($route.query?.filter) {
      filters.value = {
        ...filters.value,
        ...JSON.parse(atob(<string>$route.query?.filter))
      };
    }
  } catch (error) {
    //
  }
});

onBeforeUnmount(() => {
  $store.dispatch('removeToolbarActionButton', 'TransactionsTotals');
  $store.dispatch('removeToolbarActionButton', 'TransactionsFilter');
});
</script>

<template>
  <q-page ref="root" class="accounts-transactions" :style-fn="stylePage">
    <transactions-filter
      v-if="filterVisible"
      ref="transactionsFilter"
      :filters="filters"
      @filter-changed="doApplyFilters"
      @cancel="doCancelTransactionFilter"
    />

    <starting-balance
      v-if="isReady && account.startingBalance === null"
      ref="startingBalance"
      :account="account"
      @starting-balance-updated="doRefreshAccount"
    />

    <current-balance
      v-else-if="account"
      ref="currentBalance"
      :account="account"
    />

    <skeleton-list v-if="!isReady" :length="15" />

    <q-scroll-area
      ref="scrollArea"
      :style="`height: ${pageHeight - currentBalanceHeight}px`"
    >
      <q-infinite-scroll
        v-if="
          isReady &&
          account.balance &&
          transactionsList &&
          transactionsList.transactions.length
        "
        ref="infiniteScroller"
        :initial-index="-1"
        :offset="70"
        @load="doFetchMoreTransactions"
      >
        <q-pull-to-refresh @refresh="doRefreshPage">
          <q-list bordered separator>
            <!-- Filter info -->
            <q-item v-if="filters.name" class="transaction-filter-name-header">
              <q-item-section>
                <q-item-label :lines="1" class="text-body1">
                  <div class="row">
                    <div class="col">
                      Searching for
                      <strong>
                        {{ filters.name }}
                      </strong>
                    </div>
                    <div class="col text-right">
                      <q-icon
                        :name="'close'"
                        @click="doRemoveTransactionNameFilter"
                      />
                    </div>
                  </div>
                </q-item-label>
              </q-item-section>
            </q-item>

            <!-- Transactions list -->
            <transaction-list-item
              v-for="(transaction, idx) in transactions"
              :key="`${transaction.id}_${idx}`"
              :transaction="transaction"
              @transaction-clicked="doOpenTransaction"
              @transaction-cleared="doClearTransaction"
              @transaction-deleted="doDeleteTransaction"
            />

            <!-- <template #loading>
              <div class="row justify-center q-my-md">
                <q-spinner-dots color="primary" size="40px" />
              </div>
            </template> -->

            <!-- Ad link item -->
            <!-- <q-item v-if="shouldShowRewardLink">
              <q-item-section>
                <q-btn
                  align="left"
                  icon="do_disturb_on"
                  ripple
                  dense
                  class="text-red"
                  label="Do you hate ads"
                  @click="doOpenRewardView"
                />
              </q-item-section>
            </q-item> -->

            <!-- Padding element since I insist on using a sticky FAB -->
            <q-item :class="['transaction', 'no-border']" class="q-py-md">
              <q-item-section>
                <q-item-label :lines="4" class="text-body" />
              </q-item-section>

              <q-item-section side>
                <span></span>
              </q-item-section>
            </q-item>
            <!--/Padding element -->
          </q-list>
        </q-pull-to-refresh>
      </q-infinite-scroll>
    </q-scroll-area>

    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn
        fab
        icon="add"
        color="primary"
        data-action="new-transaction"
        @click="doOpenTransaction(null)"
      >
      </q-btn>
    </q-page-sticky>
  </q-page>
</template>

<style lang="scss">
.accounts-transactions {
  .black {
    color: var(--balance-positive);
  }
  .red {
    color: var(--balance-negative);
  }
  .withdrawal {
    color: var(--balance-negative);
  }

  .deposit {
    color: var(--balance-positive);
  }

  .transaction-filter-name-header {
    position: sticky;
    top: 0;
    z-index: 600;
    background-color: var(--transaction-list-item-current);
  }

  .transaction-name {
    font-weight: bold;
  }
  .transaction-date {
    font-size: 0.875rem;
  }

  .q-list {
    border-bottom: none;
  }
}
</style>
