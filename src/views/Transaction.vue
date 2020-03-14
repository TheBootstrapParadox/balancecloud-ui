<template>
  <div class="page__content transactions">
    <scale-loader
      v-if="!ready"
      class="loader"
    />
    <v-ons-list v-if="ready">
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Name</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="transaction.name"
              float
              class="form-item"
              :input-id="`input-name`"
              placeholder="Transaction name"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-amount`">Amount</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="transaction.amount"
              v-currency="{currency: 'USD', local: 'en'}"
              float
              class="form-item"
              type="number"
              pattern="\d*"
              :input-id="`input-amount`"
              :placeholder="`Amount of ${transaction.type}`"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Date</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="transaction.transactionDate"
              float
              class="form-item"
              type="datetime"
              :input-id="`input-name`"
              placeholder="Date of transaction"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <label
          class="center"
          :for="`switch-deposit`"
        >Deposit?</label>
        <div class="right">
          <v-ons-switch
            v-model="transactionTypeDeposit"
            :input-id="`switch-deposit`"
          />
        </div>
      </v-ons-list-item>
      <v-ons-list-item>
        <label
          class="center"
          :for="`switch-cleared`"
        >Cleared?</label>
        <div class="right">
          <v-ons-switch
            v-model="transaction.cleared"
            :input-id="`switch-cleared`"
          />
        </div>
      </v-ons-list-item>
      <v-ons-list-item>
        <div class="center">
          <span class="list-item__title">
            Notes
          </span>
          <span class="list-item__subtitle">
            <textarea
              v-model="transaction.notes.note"
              class="form-item textarea"
              rows="6"
            />
          </span>
        </div>
      </v-ons-list-item>
    </v-ons-list>

    {{ transaction }}
  </div>
</template>

<script>
import api from '@/api'
import moment from 'moment'

export default {
  name: 'Transaction',
  components: {},
  props: {},
  data() {
    return {
      ready: false,
      transaction: null,
      transactionTypeDeposit: false,
    }
  },
  computed: {},
  watch: {
    transactionTypeDeposit(v) {
      if (this.transaction.hasOwnProperty('type')) {
        this.transaction.type = v ? 'deposit' : 'withdrawal'
      }
    },

    'transaction.type'(v) {
      this.transactionTypeDeposit = v == 'deposit'
    }
  },
  created() {},
  async mounted() {
    this.$store.dispatch('addActionButton', {
      button: {
        name: 'Add',
        icon: 'fa-check',
        dataButtonType:'toolbar-save-button',
        clickHandler: this.doSaveTransaction
      },
      end: true
    })

    await this.getTransaction()
    this.ready = true
  },
  destroyed() {
    this.$store.dispatch('removeActionButton', 'Add')
  },
  methods: {
    async getTransaction() {
      if (this.$route.params.transactionId) {
        const response = await api.get(`/transactions/${this.$route.params.transactionId}?with=notes`)
        this.transaction = response.data
      } else {
        this.transaction = {
          id: 0,
          accountId: this.$route.params.accountId,
          name: null,
          type: 'withdrawal',
          transactionDate: new Date,
          amount: 0.00,
          cleared: false,
        }
      }
      if (!this.transaction.notes) {
        this.transaction.notes = {
          note: ''
        }
      }
    },

    async doSaveTransaction(evt) {
      var response
      const transaction = Object.assign({}, this.transaction)

      // Validate notes:
      console.log(transaction.notes)
      if (!transaction.notes.note) {
        delete transaction.notes
      }
      console.log('saving', transaction)
      if (this.transaction.id) {
        response = await api.put(`/transactions/${this.transaction.id}`, transaction)
      } else {
        response = await api.post(`/transactions`, transaction)
      }
      if (response.status >=200 && response.status < 299) {
        this.$store.dispatch('getAccounts', true)
        this.$router.go(-1)
      }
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
