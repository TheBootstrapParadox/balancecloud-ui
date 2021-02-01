<template>
  <div class="page__content accounts-transactions">
    <v-ons-list v-if="ready && transactions.length > 0">
      <v-ons-list-header style="position: sticky; top: 0;">
        Current Balance: <span :class="amountClass">{{ account.balance.amount | toCurrency }}</span>
      </v-ons-list-header>
        <v-ons-list-item
        v-for="(transaction,idx) in transactions"
        :key="`${transaction.id}_${idx}`"
        tappable
        modifier="chevron"
        @click="() => {doOpenTransaction(transaction)}"
      >
        <div class="center">
          <span class="list-item__title transaction-name">
            {{ transaction.name }}
          </span>
          <span class="list-item__subtitle transaction-date">
            {{ transaction.transactionDate | date }}
            <span v-if="transaction.cleared">| cleared</span>
          </span>
        </div>
        <div class="right">
          <span :class="[transaction.type]">{{ transaction.amount | toCurrency }}</span>
        </div>
      </v-ons-list-item>
      <!-- <div style="height: 4rem;"></div> -->
    </v-ons-list>

    <starting-balance
      v-if="ready && account.startingBalance === null"
      :account="account"
      @starting-balance-updated="doRefreshAccount"
    />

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

    <v-ons-modal :visible="doingLoad">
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
    Loader:()=>import('@/components/Loader'),
    TransactionsFilter:()=>import('@/views/TransactionsFilter')
  },
  data() {
    return {
      doingLoad: false,
      account: null,
      accountId: this.$route.params.accountId,
      transactionsList: [],
      filters: {
        showCleared: false,
        showFuture: true,
        daysBack: 0,
      },
      filterVisible: false,
    }
  },
  computed: {
    ready() {
      return !!this.account
    },
    amountClass() {
      let amountClass = 'black'
      if (this.account) {
        const negativeIsRed = this.account.accountType.name != 'Credit'
        if (this.account.balance.amount < 0) {
          amountClass = 'red'
        }
      }
      console.log(this.account.balance, amountClass)
      return amountClass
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
      await this.getAccount()
      this.$store.dispatch('setToolbarTitle', this.account.name)
      this.transactionsList = this.$store.getters.transactions(this.account.id)
      await this.getAccountBalance()
      await this.getTransactions()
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

    async getAccount() {
      await this.$store.dispatch('getAccounts')
      this.account = this.$store.getters.accounts.filter(a => a.id == this.$route.params.accountId)[0]
      if (this.account.startingBalance == null) {
        console.warn('no starting balance was recorded!')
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

    doRefreshAccount() {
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
  }
</style>
