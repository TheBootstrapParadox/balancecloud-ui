<template>
  <q-page class="accounts-transactions" :style-fn="stylePage">
    <transactions-filter
      v-if="filterVisible"
      ref="transactionFilters"
      :filters="filters"
      @filter-changed="doApplyFilters"
      @cancel="doCancelTransactionFilter"
    />

    <starting-balance
      v-if="ready && account.startingBalance === null"
      ref="startingBalance"
      :account="account"
      @starting-balance-updated="doRefreshAccount"
    />

    <current-balance
      v-else-if="account"
      ref="currentBalance"
      :account="account"
    />

    <skeleton-list v-if="!ready" :length="15" />

    <q-scroll-area
      ref="scrollArea"
      :style="`height: ${pageHeight - currentBalanceHeight}px`"
    >
      <q-infinite-scroll
        v-if="
          ready &&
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

            <template #loading>
              <div class="row justify-center q-my-md">
                <q-spinner-dots color="primary" size="40px" />
              </div>
            </template>

            <!-- Ad link item -->
            <q-item v-if="shouldShowRewardLink">
              <q-item-section>
                <q-btn
                  align="left"
                  icon="do_disturb_on"
                  ripple
                  dense
                  class="text-red"
                  label="Do you hate ads"
                  @click="doOpenRewardView" />
              </q-item-section>
            </q-item>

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
        @click="doOpenTransaction()"
      >
      </q-btn>
    </q-page-sticky>
  </q-page>
</template>

<script>
import { dom } from 'quasar';
import { DateTime } from 'luxon';
import api from 'src/api';
import Storage from 'src/utils/storage';
import stylePage from 'src/utils/stylepage';

import SkeletonList from 'src/components/SkeletonList';
import StartingBalance from 'src/components/StartingBalance';
import CurrentBalance from 'src/components/CurrentBalance';
import TransactionListItem from 'src/components/TransactionListItem';
import TransactionsFilter from 'src/components/TransactionsFilter';

const { height } = dom;

export default {
  name: 'AccountTransactions',
  components: {
    SkeletonList,
    StartingBalance,
    CurrentBalance,
    TransactionListItem,
    TransactionsFilter
  },
  mixins: [stylePage],
  data() {
    return {
      doingLoad: false,
      account: null,
      accountId: this.$route.params.accountId,
      transactionsList: null,
      scrollAreaHeight: 0,
      filters: {
        name: null,
        showCleared: false,
        showFuture: true,
        daysBack: 0
      },
      take: 25,
      skip: 0,
      filterVisible: false,
      state: null
    };
  },
  computed: {
    ready() {
      return !!this.account;
    },
    isTablet() {
      return this.$q.platform.is.ipad || this.$q.screen.gt.sm;
    },
    shouldShowRewardLink() {
      return this.$store.getters.rewardExpired
      && (this.$q.platform.is.cordova || process.env.NODE_ENV === 'development');
    },
    currentBalanceHeight() {
      if (!this.account) return 0;
      if (!this.$refs.currentBalance) return 0;
      return this.$refs.currentBalance?.$el.offsetHeight;
    },
    headerHeight() {
      // eslint-disable-next-line no-unused-expressions
      this.counter;
      return this.$store.getters.appHeaderHeight;
    },
    transactions() {
      try {
        if (this.transactionsList && 'transactions' in this.transactionsList) {
          return this.transactionsList.transactions;
        }
        return [];
      } catch (e) {
        console.error(e);
        return [];
      }
    }
  },
  watch: {
    '$route.params.accountId': {
      handler(accountId) {
        this.accountId = accountId;
      }
    },
    '$store.getters.latestKey': {
      handler(keyEvent) {
        this.doKeyAction(keyEvent);
      }
    },
    $route(to, from) {
      if (from.name === to.name) {
        this.refreshPage({ doLoad: true });
      }
    },
    filters(filters) {
      Storage.setJSON('accountTransactionsFilters', filters);
    }
  },
  created() {
    this.loadFilters();
    this.refreshPage();
  },
  mounted() {
    this.calculateTake();
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'TransactionsTotals',
        icon: 'timeline',
        dataButtonType: 'toolbar-timeline-button',
        clickHandler: this.doOpenTimeline
      },
      end: true
    });
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'TransactionsFilter',
        icon: 'filter_alt',
        dataButtonType: 'toolbar-filter-button',
        clickHandler: this.doToggleFilterTransactions
      },
      end: true
    });

    try {
      if (this.$route.query?.filter) {
        this.filters = { ...this.filters, ...JSON.parse(atob(this.$route.query?.filter)) };
      }
    } catch (error) {
      //
    }
  },
  beforeUnmount() {
    this.$store.dispatch('removeToolbarActionButton', 'TransactionsTotals');
    this.$store.dispatch('removeToolbarActionButton', 'TransactionsFilter');
  },
  methods: {
    calculateTake() {
      const viewHeight = height(this.$el);
      const transactionHeight = 70;
      this.take = Math.floor((viewHeight / transactionHeight) * 2);
    },

    async refreshPage(resetSkip = true) {
      // Add these up front in case the account's already been fetched this session
      // TODO: Fix duplication of work
      this.account = this.$store.getters.accounts.find(
        (a) => a.id === this.$route.params.accountId
      );
      if (this.account) {
        this.transactionsList = this.$store.getters.transactions(
          this.account.id
        );
      }

      await this.getAccount(true);
      if (this.account) {
        this.$store.dispatch('setToolbarTitle', this.account.name);
        if (resetSkip) this.skip = 0;
        this.transactionsList = this.$store.getters.transactions(
          this.account.id
        );
        await this.getAccountBalance();
        await this.getTransactions();
      }
    },

    loadFilters() {
      const filters = Storage.getJSON('accountTransactionsFilters');
      if (filters) {
        this.filters = filters;
      }
    },

    parseFilters() {
      const queryFilter = {};
      if (this.filters) {
        if (this.filters.showCleared != null) queryFilter.showCleared = this.filters.showCleared;
        if (this.filters.daysBack && !this.filters.minDate) {
          queryFilter.minDate = DateTime
            .utc()
            .minus({ days: this.filters.daysBack })
            .toString();
        }
        if (!this.filters.showFuture) queryFilter.maxDate = DateTime.utc().toString();
        if (this.filters.name) queryFilter.name = this.filters.name;
        if (this.skip > 0) {
          queryFilter.skip = this.skip * this.take;
        }
        queryFilter.take = this.take;
      }
      return queryFilter;
    },

    async getAccount(force) {
      try {
        await this.$store.dispatch('getAccounts', force);
        this.account = this.$store.getters.accounts.find(
          (a) => a.id === this.$route.params.accountId
        );
        if (!this.account) {
          this.$router.go(-1);
        } else {
          await this.$nextTick();
          if (this.account?.startingBalance == null || !this.account) {
            console.warn('no starting balance was recorded!');
          }
        }
      } catch (error) {
        //
      }
    },

    async getAccountBalance() {
      const balanceData = await this.$store.dispatch(
        'getAccountBalance',
        this.accountId
      );
      this.account.balance = balanceData;
    },

    async getTransactions(doLoad) {
      if (doLoad) {
        this.doingLoad = true;
      }
      const queryFilter = this.parseFilters();
      const accountTransactions = await this.$store.dispatch(
        'getAccountTransactions',
        {
          accountId: this.account.id,
          params: queryFilter
        }
      );
      this.transactionsList = accountTransactions;
      if (doLoad) {
        this.doingLoad = false;
      }
    },

    async doFetchMoreTransactions(index, done) {
      if (!index || !this.account) {
        done();
        return;
      } if (this.transactionsList.transactions.length < this.take) {
        done();
        return;
      }

      this.skip++;
      const queryFilter = this.parseFilters();
      const accountTransactions = await this.$store.dispatch(
        'getAccountTransactions',
        {
          accountId: this.account.id,
          params: queryFilter
        }
      );
      this.transactionsList.transactions.push(
        ...accountTransactions.transactions
      );
      done(accountTransactions.count < this.take);
    },

    doRefreshPage(done) {
      this.refreshPage(true).then(() => {
        done();
      });
    },

    doRefreshAccount() {
      this.getAccountBalance();
      // this.refreshPage(false)
    },

    doKeyAction(evt) {
      const {
        key, shiftKey, metaKey, altKey
      } = evt;
      if (!this.filterVisible) {
        if (shiftKey) {
          switch (key) {
            case 'n':
              this.doOpenTransaction(null);
              break;
            case '?':
              break;
            default: break;
          }
        }
        if (!shiftKey && !metaKey && !altKey) {
          switch (key) {
            case '/':
              this.doToggleFilterTransactions();
              break;
            default: break;
          }
        }
      } else if (this.filterVisible) {
        switch (key) {
          case 'escape':
            this.doCancelTransactionFilter(true);
            break;
          case 'enter':
            this.doApplyFilters(this.$refs.transactionFilters.data);
            break;
          default: break;
        }
      }
    },

    doOpenRewardView() {
      this.$router.push('/app/reward');
    },

    doOpenTransaction(id) {
      if (id) {
        this.$router.push(
          `/app/accounts/${this.$route.params.accountId}/transactions/${id}`
        );
      } else {
        this.$router.push(
          `/app/accounts/${this.$route.params.accountId}/transactions/`
        );
      }
    },

    async doClearTransaction(id) {
      try {
        const transaction = this
          .transactionsList
          .transactions
          .find(
            // eslint-disable-next-line no-shadow
            (transaction) => transaction.id === id
          );
        transaction.cleared = !transaction.cleared;
        await api.put(
          `/transactions/${transaction.id}`,
          transaction
        );
        if (!this.filters.showCleared) {
          this.transactionsList.transactions.splice(
            this.transactionsList.transactions.findIndex(
              // eslint-disable-next-line no-shadow
              (transaction) => transaction.id === id
            ),
            1
          );
        }
        this.doRefreshAccount();
      } catch (e) {
        //
      }
    },

    async doDeleteTransaction(id) {
      try {
        const transaction = this.transactionsList.transactions.filter(
          (singleTransaction) => singleTransaction.id === id
        )[0];
        transaction.cleared = !transaction.cleared;
        await api.delete(`/transactions/${transaction.id}`);
        this.transactionsList.transactions.splice(
          this.transactionsList.transactions.findIndex(
            (singleTransaction) => singleTransaction.id === id
          ),
          1
        );
        this.doRefreshAccount();
      } catch (e) {
        //
      }
    },

    doOpenTimeline() {
      this.$router.push(
        `/app/accounts/${this.$route.params.accountId}/totals`
      );
    },

    doToggleFilterTransactions() {
      if (!this.filterVisible) {
        this._filters = JSON.parse(JSON.stringify(this.filters));
        delete this.filters.minDate;
        delete this.filters.maxDate;
        this.filterVisible = true;
      } else {
        this.doCancelTransactionFilter(true);
      }
    },

    doRemoveTransactionNameFilter() {
      this.filters.name = null;
      this.doApplyFilters(this.filters);
    },

    doApplyFilters(filters) {
      Storage.setJSON('accountTransactionsFilters', filters);
      this.filters = filters;
      this.filterVisible = false;
      this.skip = 0;
      this.$refs.scrollArea.setScrollPosition('vertical', 120);
      setTimeout(() => {
        this.getTransactions(true);
        if (this.$refs.infiniteScroller) {
          this.$refs.infiniteScroller.resume();
          this.$refs.infiniteScroller.reset();
        }
      }, 60);
    },

    doCancelTransactionFilter(cancelled) {
      if (cancelled) this.filters = this._filters;
      this.filterVisible = false;
    }
  }
};
</script>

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
    position:sticky;
    top: 0;
    z-index:600;
    background-color:var(--transaction-list-item-current);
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
