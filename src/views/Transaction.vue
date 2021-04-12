<template>
  <div class="page__content transactions">
    <v-ons-list>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Name</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-if="transaction"
              ref="transactionName"
              v-model="transaction.name"
              spellcheck="true"
              type="text"
              class="form-item"
              :input-id="`input-name`"
              :autocapitalize="autocapitalizeSetting"
              :autofocus="shouldAutofocus"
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
            <ons-input
              v-if="transaction"
              ref="transactionAmount"
              type="text"
              pattern="[a-z]*"
              inputmode="decimal"
              step="0.01"
              input-id="input-amount"
              placeholder="Amount of withdrawal"
              class="form-item"
            >
              <input
                id="input-amount"
                v-model="transaction.amount"
                v-currency="vCurrencyOptions"
                type="text"
                class="text-input"
                inputmode="decimal"
                pattern="[a-z]*"
                placeholder="Amount of withdrawal"
                step="0.01"
              >
              <span class="text-input__label text-input--material__label--active">
                Amount of withdrawal
              </span>
            </ons-input>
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
              v-if="transaction"
              v-model="transaction.transactionDate"
              class="form-item"
              type="datetime-local"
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
        >{{ account.accountType.depositName }}?</label>
        <div class="right">
          <v-ons-switch
            v-if="transaction"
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
            v-if="transaction"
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
              v-if="transaction"
              v-model="transaction.notes.note"
              class="form-item textarea"
              rows="6"
            />
          </span>
        </div>
      </v-ons-list-item>
    </v-ons-list>
    <v-ons-button
      v-if="existingTransaction"
      modifier="large"
      class="danger"
      @click="doDeleteTransaction"
    >
      Delete Transaction
    </v-ons-button>
    <v-ons-modal :visible="doingNetworkActivity">
      <p style="text-align: center">
        <loader />
      </p>
    </v-ons-modal>
  </div>
</template>

<script>
import api from '@/api'
import moment from 'moment'
import { CurrencyDirective } from 'vue-currency-input'

export default {
  name: 'Transaction',
  directives: {
    currency: CurrencyDirective
  },
  components: {
    Loader:() => import ('@/components/Loader')
  },
  props: {},
  data() {
    return {
      transaction: null,
      transactionTypeDeposit: false,
      doingNetworkActivity: false,
    }
  },
  computed: {
    account() {
      return this.$store.getters.account(this.$route.params.accountId);
    },
    autocapitalizeSetting() {
      return this.$ons.platform.isAndroid() ? 'words' : 'on';
    },
    vCurrencyOptions(){
      return {
        locale: 'en-US',
        currency: {
          prefix: window.currencySymbol
        },
        autoDecimalMode: true,
        distractionFree: false,
        allowNegative: false,
      }
    },
    existingTransaction() {
      return this.transaction && this.transaction.id
    },
    shouldAutofocus() {
      return !this.existingTransaction
    }
  },
  watch: {
    '$store.getters.keyEvents': {
      deep: true,
      handler(keyEvent) {
        this.doKeyAction(keyEvent[0])
      }
    },

    transactionTypeDeposit(v) {
      if (this.transaction.hasOwnProperty('type')) {
        this.transaction.type = v ? 'deposit' : 'withdrawal'
      }
    },

    'transaction.type'(v) {
      this.transactionTypeDeposit = v == 'deposit'
    }
  },
  async mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'fa-check',
        dataButtonType:'toolbar-save-button',
        clickHandler: this.doSaveTransaction
      },
      end: true
    })
    await this.getTransaction()
  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'Add')
  },
  methods: {
    async getTransaction() {
      try {
        if (this.$route.params.transactionId) {
          this.doingNetworkActivity = true
          const response = await api.get(`/transactions/${this.$route.params.transactionId}?with=notes`)
          this.doingNetworkActivity = false
          this.transaction = response.data
          this.transaction.transactionDate = moment.utc(this.transaction.transactionDate).local().format('YYYY-MM-DDTHH:mm:ss')
        } else {
          this.transaction = {
            id: 0,
            accountId: this.$route.params.accountId,
            name: null,
            type: 'withdrawal',
            transactionDate: moment.utc(new Date).local().format('YYYY-MM-DDTHH:mm:ss'),
            amount: 0.00,
            cleared: false,
          }
          this.focusTransactionNameField()
        }
        if (!this.transaction.notes) {
          this.transaction.notes = {
            note: ''
          }
        }
      } catch (error) {
        this.doingNetworkActivity = false
        this.$ons.notification.toast('An error occurred trying to load this transaction.', { timeout: 5000})
      }
    },

    focusTransactionNameField() {
      setTimeout(() => {
        this.$refs.transactionName.$el.querySelector('input').focus()
      },0);
    },

    doDeleteTransaction(){
      this.doingNetworkActivity = true
      this.$ons.notification.confirm({
        title: "Are you sure?",
        message: "Things like this are not undoable."
      })
      .then((confirmDelete) => {
        if (confirmDelete) {
          api.delete(`/transactions/${this.transaction.id}`)
          .then((response) => {
            this.$store.dispatch('getAccounts', true)
            this.$router.go(-1)
            this.doingNetworkActivity = false
          })
          .catch((error) => {
            this.$ons.notification.toast(error.data.message, { timeout: 5000 })
            this.doingNetworkActivity = false
          })
        } else {
          this.doingNetworkActivity = false
        }
      })
    },

    doKeyAction($keyEvent) {
      const target = $keyEvent.target
      const shiftKey = $keyEvent.shiftKey
      const key = $keyEvent.key
      if (target.tagName !== 'INPUT' && shiftKey) {
        switch (key.toLowerCase()) {
          case 'c':
            this.transaction.cleared = !this.transaction.cleared
            break;
          case 'd':
            this.transactionTypeDeposit = !this.transactionTypeDeposit
            break;
        }
      } else if (shiftKey && key == 'Enter') {
        this.doSaveTransaction($keyEvent)
      }
    },

    async doSaveTransaction(evt) {
      if (this.doingNetworkActivity) {
        return
      }
      this.doingNetworkActivity = true
      var response
      const transaction = Object.assign({}, this.transaction)
      if (!transaction.name) {
        transaction.name = transaction.type
      }
      transaction.name = transaction.name.trim()
      transaction.transactionDate = moment(transaction.transactionDate).utc().format('YYYY-MM-DDTHH:mm:ss')
      transaction.amount = Number(String(transaction.amount).replace(/[^\.\d]*/g,''))

      // Validate notes:
      if (!transaction.notes.note) {
        delete transaction.notes
      }
      try {
        if (this.transaction.id) {
          response = await api.put(`/transactions/${this.transaction.id}`, transaction)
        } else {
          response = await api.post(`/transactions`, transaction)
        }
        if (response.status >=200 && response.status < 299) {
          this.$store.dispatch('getAccounts', true)
          this.$router.go(-1)
          this.doingNetworkActivity = false
        }
      } catch(error) {
        console.error(error)
        this.$ons.notification.toast(error.data.message, { timeout: 5000 })
        this.doingNetworkActivity = false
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

    .danger {
      margin-top: 1rem;
    }
  }
</style>
