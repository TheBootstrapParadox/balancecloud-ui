<template>
  <div class="page__content accounts-transactions">
    <scale-loader
      v-if="!ready"
      class="loader"
    />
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
          <span class="list-item__subtitle transaction-date">{{ transaction.transactionDate }}</span>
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
  components: {},
  props: {},
  data() {
    return {
      ready: false,
      account: null,
      transactionsList: [],
    }
  },
  computed: {},
  watch: {},
  async created() {
    await this.getAccount()
    this.$store.dispatch('setToolbarTitle', this.account.name)
  },
  async mounted() {
    await this.getTransactions()
    this.ready = true
  },
  methods: {
    async getAccount() {
      await this.$store.dispatch('getAccounts')
      this.account = this.$store.state.accounts.accounts.filter(a => a.id == this.$route.params.accountId)[0]
    },

    async getTransactions() {
      const response = await api.get(`/accounts/${this.$route.params.accountId}/transactions`)
      this.transactionsList = response.data
    },

    doOpenTransaction(transaction) {
      if (transaction) {
        this.$router.push(`/accounts/${this.$route.params.accountId}/transactions/${transaction.id}`)
      } else {
        this.$router.push(`/accounts/${this.$route.params.accountId}/transactions/`)
      }
    }
  },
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
