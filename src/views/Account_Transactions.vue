<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onBeforeMount,
  onBeforeUnmount,
  ref,
  reactive,
  watch
} from 'vue';
import { useRouter, useRoute, RouteLocationNormalizedLoaded } from 'vue-router';
import {
  dom, QInfiniteScroll, QPage, QScrollArea, useQuasar
} from 'quasar';
import { DateTime } from 'luxon';

import Storage from 'src/utils/storage';

import useStylePage from 'src/composables/useStylePage';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

import SkeletonList from 'src/components/SkeletonList.vue';
import StartingBalance from 'src/components/StartingBalance.vue';
import CurrentBalance from 'src/components/CurrentBalance.vue';
import TransactionListItem from 'src/components/TransactionListItem.vue';
import TransactionsFilter from 'src/components/TransactionsFilter.vue';
import type { Account, Transaction, Uuid } from 'src/types/models';
import { FilterQueryData, FilterData } from 'src/types/filter-data';

// TYPE DEFINITIONS

interface TransactionsList {
  transactions: Transaction[];
  count: number;
}

// INJECTIONS
const accountsStore = useAccountsStore();
const toolbarStore = useToolbarStore();
const keyeventsStore = useKeyeventsStore();
const $router = useRouter();
const $route = useRoute();
const $q = useQuasar();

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
const account = computed<Account>(() => accountsStore.accounts?.find(
  (a: { id: string | string[] }) => a.id === accountId.value
));

const transactionsList = reactive<TransactionsList>({
  transactions: [],
  count: 0
});
const filters = defineModel<FilterData>({
  default: () => ({
    name: '',
    showCleared: false,
    showFuture: true,
    daysBack: 0,
    minDate: null,
    maxDate: null
  })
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
const transactions = computed(() => transactionsList?.transactions ?? []);
const accountId = computed(() => $route.params.accountId);
const clearTransactionsMode = ref<boolean>(false);
const transactionsToClear = ref<Set<Uuid>>(new Set());

watch(
  () => root.value,
  (r) => {
    const viewHeight = r ? height(r.$el) : 0;
    const transactionHeight = 70;
    paging.take = Math.floor((viewHeight / transactionHeight) * 2);
  }
);

watch(
  () => keyeventsStore.latestKey,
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
  (f, p) => {
    Storage.setJSON('accountTransactionsFiltersOld', p);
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
  const accountTransactions = await accountsStore.getAccountTransactions({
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
    key, ctrlKey, shiftKey, metaKey, altKey
  } = evt;
  if (filterVisible.value) return;

  if (shiftKey && !ctrlKey && !metaKey && !altKey) {
    switch (key) {
      case 'n':
        doOpenTransaction(null);
        break;
      case '?':
        doOpenHelp();
        break;
      default:
        break;
    }
  }
  if (ctrlKey && !shiftKey && !altKey && !metaKey) {
    switch (key) {
      case ',':
        $router.push('/app/settings');
        break;
      default:
        break;
    }
  }
  if (!ctrlKey && !shiftKey && !metaKey && !altKey) {
    switch (key) {
      case '[':
        doSwitchAccounts('prev');
        break;
      case ']':
        doSwitchAccounts('next');
        break;
      case '/':
        doToggleFilterTransactions();
        break;
      default:
        break;
    }
  }
};

const doOpenHelp = () => {
  $q.dialog({
    title: 'Keyboard Shortcuts',
    message: `
      <div class="text-left">
        <p><strong>Shift + N</strong> - New transaction</p>
        <p><strong>?</strong> - Show this help</p>
        <p><strong>/</strong> - Toggle filter</p>
        <p><strong>[</strong> - Previous account</p>
        <p><strong>]</strong> - Next account</p>
        <p><strong>Ctrl + ,</strong> - Settings</p>
      </div>
    `,
    html: true
  });
};

const doSwitchAccounts = (direction: 'next' | 'prev') => {
  const accountIndex = accountsStore.accounts.findIndex(
    (a: { id: string }) => a.id === account.value.id
  );
  // eslint-disable-next-line no-nested-ternary
  const destinationIndex = direction === 'next'
    ? (accountIndex + 1) % accountsStore.accounts.length
    : accountIndex - 1 < 0
      ? accountsStore.accounts.length - 1
      : accountIndex - 1;
  $router.replace(
    `/app/accounts/${accountsStore.accounts[destinationIndex].id}`
  );
};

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
    await accountsStore.updateTransaction(transaction);
    if (!filters.value.showCleared) {
      transactionsList.transactions.splice(
        transactionsList.transactions.findIndex(
          (t: Transaction) => t.id === id
        ),
        1
      );
    }
    doRefreshAccount();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    //
  }
};

const doDeleteTransaction = async (id: Uuid) => {
  try {
    await accountsStore.deleteTransaction({
      accountId: accountId.value,
      transactionId: id
    });
    transactionsList.transactions.splice(
      transactionsList.transactions.findIndex(
        (singleTransaction: Transaction) => singleTransaction.id === id
      ),
      1
    );
    doRefreshAccount();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
  const oldFilter = Storage.getJSON(
    'accountTransactionsFiltersOld'
  ) as FilterData;
  if (oldFilter && oldFilter.name !== filters.value.name) {
    filters.value = { ...oldFilter };
  } else {
    filters.value.name = '';
  }
  doApplyFilters(filters.value);
};

const doApplyFilters = (newFilters: FilterData) => {
  Storage.setJSON('accountTransactionsFilters', filters.value);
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

const doSetTransactions = (transactionId: Uuid) => {
  if (transactionsToClear.value.has(transactionId)) {
    transactionsToClear.value.delete(transactionId);
  } else {
    transactionsToClear.value.add(transactionId);
  }
};

const doClearSelectedTransactions = () => {
  clearTransactionsMode.value = false;
  try {
    while (transactionsToClear.value.size) {
      const transactionId = transactionsToClear.value.values().next().value;
      transactionsToClear.value.delete(transactionId);
      doClearTransaction(transactionId);
    }
  } catch (error) {
    console.error(error);
  }
};

// OTHER FUNCTIONS

const refreshPage = async (resetSkip = true) => {
  // Add these up front in case the account's already been fetched this session
  if (!account.value) await getAccount(true);
  if (account.value) {
    toolbarStore.setToolbarTitle(account.value.name);
    if (resetSkip) paging.skip = 0;
    Object.assign(
      transactionsList,
      accountsStore.transactions(account.value.id)
    );
    await getAccountBalance();
    await getTransactions();
  }
};

const loadFilters = () => {
  const storedFilters: FilterData = Storage.getJSON(
    'accountTransactionsFilters'
  );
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
    await accountsStore.getAccounts(force);
    if (!account.value) {
      $router.go(-1);
    } else {
      await nextTick();
      const { startingBalance } = account.value;
      if (startingBalance === null) {
        console.warn('no starting balance was recorded!');
      }
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    //
  }
};

const getAccountBalance = async () => {
  const balanceData = await accountsStore.getAccountBalance(accountId.value);
  account.value.balance = balanceData;
};

const getTransactions = async (doLoad?: boolean) => {
  if (doLoad) {
    doingLoad.value = true;
  }
  const queryFilter = parseFilters();
  const accountTransactions = await accountsStore.getAccountTransactions({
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
  toolbarStore.addToolbarActionButton({
    button: {
      name: 'ClearTransactions',
      icon: 'clear_all',
      dataButtonType: 'toolbar-clear-button',
      clickHandler() {
        transactionsToClear.value.clear();
        clearTransactionsMode.value = !clearTransactionsMode.value;
      }
    },
    end: true
  });
  toolbarStore.addToolbarActionButton({
    button: {
      name: 'TransactionsTotals',
      icon: 'timeline',
      dataButtonType: 'toolbar-timeline-button',
      clickHandler: doOpenTimeline
    },
    end: true
  });
  toolbarStore.addToolbarActionButton({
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    //
  }
});

onBeforeUnmount(() => {
  toolbarStore.removeToolbarActionButton('ClearTransactions');
  toolbarStore.removeToolbarActionButton('TransactionsTotals');
  toolbarStore.removeToolbarActionButton('TransactionsFilter');
});
</script>

<template>
  <q-page ref="root" class="accounts-transactions" :style-fn="stylePage">
    <transactions-filter
      ref="transactionsFilter"
      v-model="filters"
      :show="filterVisible"
      @submit="doApplyFilters"
      @cancel="doCancelTransactionFilter"
    />

    <skeleton-list v-if="!isReady" :length="15" data-testid="transactions-loading" />

    <q-scroll-area
      ref="scrollArea"
      :class="{ dimmed: filterVisible }"
      :style="`height: ${pageHeight}px`"
    >
      <q-infinite-scroll
        v-if="isReady"
        ref="infiniteScroller"
        :initial-index="-1"
        :offset="70"
        @load="doFetchMoreTransactions"
      >
        <starting-balance
          v-if="isReady && account.startingBalance === null"
          ref="startingBalance"
          data-testid="starting-balance"
          :account="account"
          @starting-balance-updated="doRefreshAccount"
        />

        <current-balance
          v-else-if="account"
          ref="currentBalance"
          :account="account"
          :show-account-navigation="accountsStore.accounts?.length > 1"
          @navigate-to="doSwitchAccounts"
        />

        <q-btn
          v-if="clearTransactionsMode"
          data-testid="clear-selected"
          :disable="!transactionsToClear.size"
          ripple
          :color="!transactionsToClear.size ? 'secondary' : 'primary'"
          label="Clear Selected Transactions"
          style="width: 100%; position: sticky; z-index: 60; top: 4.5rem"
          @click="doClearSelectedTransactions"
        />
        <q-pull-to-refresh @refresh="doRefreshPage">
          <q-list v-if="account.balance" bordered separator>
            <!-- Filter info -->
            <q-item v-if="filters.name" class="transaction-filter-name-header" data-testid="name-filter-header">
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
                        data-testid="clear-name-filter"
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
              :data-testid="`transaction-${transaction.id}`"
              :transaction="transaction"
              :clear-mode="clearTransactionsMode"
              :clear-set="transactionsToClear.has(transaction.id)"
              @transaction-set="doSetTransactions"
              @transaction-clicked="doOpenTransaction"
              @transaction-cleared="doClearTransaction"
              @transaction-deleted="doDeleteTransaction"
            />
            <q-item :class="['transaction', 'no-border']" class="q-py-md">
              <q-item-section>
                <q-item-label :lines="6" class="text-body" />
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
        v-if="!clearTransactionsMode"
        fab
        icon="add"
        color="primary"
        data-testid="new-transaction" data-action="new-transaction"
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
    font-size: 0.75rem;
  }

  .q-list {
    border-bottom: none;
  }
}
</style>
