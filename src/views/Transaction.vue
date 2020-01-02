<template>
  <div class="transactions">
    <scale-loader v-if="!ready" class="loader"/>
    <v-ons-list v-if="ready">
      <v-ons-list-item>
        <v-ons-input class="form-item" placeholder="Name" v-model="transaction.name" />
      </v-ons-list-item>
      <v-ons-list-item>
        <label class="left">
          <v-ons-radio :input-id="`radio-deposit`" class="form-item" :value="'deposit'" v-model="transaction.type" />
        </label>
        <label class="center" :for="`radio-deposit`">Deposit</label>
      </v-ons-list-item>
      <v-ons-list-item>
        <label class="left">
          <v-ons-radio :input-id="`radio-withdrawal`" class="form-item" :value="'withdrawal'" v-model="transaction.type" />
        </label>
        <label class="center" :for="`radio-withdrawal`">Withdrawal</label>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-input class="form-item" placeholder="Amount" v-model="transaction.amount" />
      </v-ons-list-item>
      <v-ons-list-item>
        <textarea class="form-item textarea" rows="3" placeholder="Notes" v-model="transaction.notes.note"></textarea>
      </v-ons-list-item>
    </v-ons-list>
  </div>
</template>

<script>
import api from '@/api'
export default {
  name: 'Transaction',
  components: {},
  props: {},
  data() {
    return {
      ready: false,
      transaction: null,
    }
  },
  computed: {},
  watch: {},
  created() {},
  async mounted() {
    if (this.$route.params.transactionId) {
      await this.getTransaction()
      console.log(this.transaction)
      this.ready = true
    }
  },
  methods: {
    async getTransaction() {
      this.account = this.$store.state.accounts.accounts.filter(a => a.id == this.$route.params.accountId)[0]
    },

    async getTransaction() {
      const response = await api.get(`/transactions/${this.$route.params.transactionId}?with=notes`)
      this.transaction = response.data
      if (!this.transaction.notes) {
        this.transaction.notes = {
          note: null
        }
      }
    },

    doOpenTransaction(transaction) {
    }
  },
}
</script>

<style lang="scss">
  .transactions {
    .loader {
      margin:auto;
      min-height:100%;
      text-align:center;
    }

    .form-item {
      width: 100%;
    }
  }
</style>
