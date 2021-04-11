<template>
  <div class="page__content accounts-transactions">
    <starting-balance
      v-if="ready && account.startingBalance === null"
      :account="account"
      @starting-balance-updated="doRefreshAccount"
    />

    <v-ons-list v-if="ready && account.balance && transactionsList">
      <v-ons-pull-hook
        :action="doRefreshPage"
        @changestate="state = $event.state"
      >
        <span v-show="state === 'initial'"> <i class="fa fa-arrow-down"/> </span>
        <span v-show="state === 'preaction'"> <i class="fa fa-arrow-up"/> </span>
        <span v-show="state === 'action'"> <i class="fa fa-refresh spin"/> </span>
      </v-ons-pull-hook>

      <v-ons-list-title style="position: sticky; top: 0;">
        <current-balance :account.sync="account" />
      </v-ons-list-title>

      <transaction-list-item
        v-for="(transaction,idx) in transactions"
        :key="`${transaction.id}_${idx}`"
        :transaction="transaction"
        @transaction-clicked="() => {doOpenTransaction(transaction)}"
      />
      <!-- <div style="height: 4rem;"></div> -->
      <v-ons-list-item v-if="transactions.length == 0">
        <div class="center">
          <p>No transactions found.</p>
          <!-- <p>Have you entered any transactions? Is your seleced filter too small?</p> -->
        </div>
      </v-ons-list-item>

    </v-ons-list>

    <transactions-filter
      :visible="filterVisible"
      :filters="filters"
      @filter-changed="doApplyFilters"
      @cancel="doCancelTransactionFilter"
    />

    <v-ons-fab
      data-action="new-transaction"
      :position="'bottom right'"
      @click="() => { doOpenTransaction() }"
    >
      <v-ons-icon icon="md-plus" />
    </v-ons-fab>

    <v-ons-modal :visible="doingLoad || !transactionsList">
      <p style="text-align: center">
        <loader />
      </p>
    </v-ons-modal>
  </div>
</template>

<script>
import Storage from '@/utils/storage'
import moment from 'moment'

export default {
  name: 'AccountTransactions',
  components: {
    StartingBalance:()=>import('@/components/StartingBalance'),
    CurrentBalance:()=>import('@/components/CurrentBalance'),
    TransactionListItem:()=>import('@/components/TransactionListItem'),
    Loader:()=>import('@/components/Loader'),
    TransactionsFilter:()=>import('@/views/TransactionsFilter')
  },
  data() {
    return {
      doingLoad: false,
      account: null,
      accountId: this.$route.params.accountId,
      transactionsList: null,
      filters: {
        showCleared: false,
        showFuture: true,
        daysBack: 0,
      },
      filterVisible: false,
      state: null,
    }
  },
  computed: {
    ready() {
      return !!this.account
    },
    tablet() {
      return this.$ons.platform.isAndroidTablet() || this.$ons.platform.isIPad()
    },
    transactions() {
      try {
        if (this.transactionsList && this.transactionsList.hasOwnProperty('transactions')) {
          return this.transactionsList.transactions
        } else {
          return []
        }
      } catch(e) {
        console.error(e)
        return []
      }
    }
  },
  watch: {
    '$route.params.accountId': {
      handler(accountId) {
        this.accountId = accountId
      }
    },
    '$store.getters.keyEvents': {
      deep: true,
      handler(keyEvent) {
        this.doKeyAction(keyEvent[0])
      }
    },
    $route (to, from) {
      if (from.name === to.name) {
        this.refreshPage({ doLoad: true })
      }
    },
    filters(filters) {
      Storage.setJSON('accountTransactionsFilters',filters)
    }
  },
  created() {
    // Show Banner
    if (this.$store.getters.isCordova) {
      console.log('showing ad mob banner')
      this.$store.dispatch('showBanner')
    }

    this.loadFilters();
    this.doUpEventListeners(true)
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'TransactionsFilter',
        icon: 'fa-filter',
        dataButtonType:'toolbar-filter-button',
        clickHandler: this.doOpenFilterTransactions
      },
      end: true
    })
    this.refreshPage()
  },
  beforeDestroy() {
    this.doUpEventListeners(false)
    // Hide Banner
    if (this.$store.getters.isCordova) {
      this.$store.dispatch('hideBanner')
    }
  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'TransactionsFilter')
  },
  methods: {
    async refreshPage() {
      await this.getAccount(true)
      if (this.account) {
        this.$store.dispatch('setToolbarTitle', this.account.name)
        this.transactionsList = this.$store.getters.transactions(this.account.id)
        await this.getAccountBalance()
        await this.getTransactions()
      }
    },

    loadFilters() {
      const filters = Storage.getJSON('accountTransactionsFilters')
      if (filters) {
        this.filters = filters
      }
    },

    parseFilters() {
      let queryFilter = {};
      if (this.filters) {
        if (this.filters.showCleared != null) {
          queryFilter.showCleared = [this.filters.showCleared]
        }
        if (this.filters.daysBack) {
        // queryFilter.maxDate = [moment.utc().toISOString()]
        queryFilter.minDate = [moment.utc().subtract(this.filters.daysBack,"days").toISOString()]
        }
        if (!this.filters.showFuture) {
        queryFilter.maxDate = [moment.utc().toISOString()]
        // queryFilter.minDate = [moment.utc().subtract(this.filters.daysBack,"days").toISOString()]
        }
      }
      return queryFilter;
    },

    async getAccount(force) {
      try {
        await this.$store.dispatch('getAccounts', force)
        this.account = this.$store.getters.accounts.filter(a => a.id == this.$route.params.accountId)[0]
        if (!this.account) {
          this.$router.go(-1)
        } else {
          this.$nextTick(() => {
            if (this.account.startingBalance == null) {
              console.warn('no starting balance was recorded!')
            }
          })
        }
      } catch(error) {
        //
      }
    },

    async getAccountBalance() {
      const balanceData  = await this.$store.dispatch('getAccountBalance',this.accountId)
      this.account.balance = balanceData
    },

    async getTransactions(doLoad) {
      if (doLoad) {
        this.doingLoad = true
      }
      const queryFilter = this.parseFilters()
      const transactions = await this.$store.dispatch('getAccountTransactions', {
        accountId: this.account.id,
        params: queryFilter
      })
      this.transactionsList = transactions
      if (doLoad) {
        this.doingLoad = false
      }
    },

    doUpEventListeners(on) {
      return
      const type = "keydown"
      const element = document.querySelector('body')
      on = !!on
      if (on) {
        element.addEventListener(type,this.doKeyAction.bind(this))
      } else {
        element.removeEventListener(type,this.doKeyAction)
      }
    },

    doRefreshPage(done) {
      this.refreshPage(true)
      .then(() => {
        done()
      })
    },

    doRefreshAccount() {
      console.log('refreshing account')
      this.refreshPage()
    },

    doKeyAction({key,code,shiftKey,altKey,ctrlKey,metaKey}) {
      switch (key.toLowerCase()) {
        case 'n':
          if (shiftKey)
            this.doOpenTransaction(null)
          break;
      }
    },

    doOpenTransaction(transaction) {
      if (transaction) {
        this.$router.push(`/accounts/${this.$route.params.accountId}/transactions/${transaction.id}`)
      } else {
        this.$router.push(`/accounts/${this.$route.params.accountId}/transactions/`)
      }
    },

    doOpenFilterTransactions() {
      this._filters = JSON.parse(JSON.stringify(this.filters))
      this.filterVisible = true
    },

    doApplyFilters(filters) {
      Storage.setJSON('accountTransactionsFilters',filters)
      this.filterVisible = false
      this.getTransactions(true)
    },

    doCancelTransactionFilter(cancelled) {
      if (cancelled)
        this.filters = this._filters
      this.filterVisible = false
    },
  }
}
</script>

<style lang="scss">
  .accounts-transactions {
    .black {
      color: #000;
    }
    .red {
      color: #f00;
    }
    .loader {
      margin:auto;
      min-height:100%;
      text-align:center;
    }

    .withdrawal {
      color: #f00;
    }

    .transaction-name {
      font-weight: bold;
    }
    .transaction-date {
      font-size: 0.875rem;
    }

    .spin {
      animation: spinning 1s linear infinite;
    }
  }

  @keyframes spinning {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
</style>
