<template>
  <div class="page__content accounts-transactions">
    <loader v-if="!ready"  />
    <v-ons-list v-if="ready && transactionsList.length > 0">
      <v-ons-list-header>
        Current Balance: {{ account.balance.amount | toCurrency }}
      </v-ons-list-header>
      <v-ons-list-item
        v-for="transaction in transactionsList"
        :key="transaction.id"
        :class="[transaction.type]"
        tappable
        modifier="chevron"
        @click="() => {doOpenTransaction(transaction)}"
      >
        <div class="center">
          <span class="list-item__title transaction-name">{{ transaction.name }}</span>
          <span class="list-item__subtitle transaction-date">{{ transaction.transactionDate | date }}</span>
        </div>
        <div class="right">
          {{ transaction.amount | toCurrency }}
        </div>
      </v-ons-list-item>
    </v-ons-list>
    <v-ons-card v-if="ready && transactionsList.length == 0">
      <div class="title">
        No Transactions Yet
      </div>
      <div class="content">
        Why don't you begin by adding a transaction?
      </div>
    </v-ons-card>

    <transactions-filter
      :visible="filterVisible"
      :filters="filters"
      @filter-changed="doLoadTransactionsAgain"
      @cancel="doCancelTransactionFilter"
    />

    <v-ons-fab
      data-action="new-transaction"
      :position="'bottom right'"
      @click="() => { doOpenTransaction() }"
    >
      <v-ons-icon icon="md-plus" />
    </v-ons-fab>
  </div>
</template>

<script>
import api from '@/api'
export default {
  name: 'AccountTransactions',
  components: {
    Loader:()=>import('@/views/Loader'),
    TransactionsFilter:()=>import('@/views/TransactionsFilter')
  },
  props: {},
  data() {
    return {
      ready: false,
      account: null,
      accountId: this.$route.params.accountId,
      transactionsList: [],
      filters: {
        showCleared: false,
        minDate: null,
        maxDate: null,
      },
      filterVisible: false,
    }
  },
  computed: {},
  watch: {},
  async created() {
    await this.getAccount()
    this.$store.dispatch('setToolbarTitle', this.account.name)
    this.transactionsList = this.$store.getters.transactions
    if (this.transactionsList.length > 0) {
      this.ready = true
    }
  },
  async mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'TransactionsFilter',
        icon: 'fa-filter',
        dataButtonType:'toolbar-filter-button',
        clickHandler: this.doOpenFilterTransactions
      },
      end: true
    })
    await this.getAccountBalance()
    await this.getTransactions()
    this.ready = true

  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'TransactionsFilter')
  },
  methods: {
    async getAccount() {
      await this.$store.dispatch('getAccounts')
      this.account = this.$store.state.accounts.accounts.filter(a => a.id == this.$route.params.accountId)[0]
    },

    async getAccountBalance() {
      const response  = await api.getAccountBalance(this.accountId)
      this.account.balance = response.data
    },

    async getTransactions() {
      let url = `/accounts/${this.accountId}/transactions`
      if (this.filters) {
        let queryFilter = new URLSearchParams
        for (let prop in this.filters) {
          if (this.filters[prop] !== null) {
            queryFilter.set(prop, this.filters[prop])
          }
        }
        url += `?${queryFilter.toString()}`
      }
      const transactions = await this.$store.dispatch('getAccountTransactions', this)
      this.$store.dispatch('storeApiRequest', {
        page: 'AccountTransactions',
        data: transactions
      })
      this.transactionsList = transactions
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

    doLoadTransactionsAgain(filters) {
      this.filters = filters
      this.filterVisible = false
      this.getTransactions()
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
