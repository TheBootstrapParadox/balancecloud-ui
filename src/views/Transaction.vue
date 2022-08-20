<template>
  <q-page class="transactions">
    <q-form
      @submit="doSaveTransaction"
    >
      <q-list>
        <q-item>
          <q-item-section>
              <input-select
                v-if="transaction"
                ref="transactionName"
                use-input
                v-model="transaction.name"
                spellcheck="true"
                type="text"
                class="form-item"
                :input-id="`input-name`"
                :options="transactionNamesList"
                :option-label="'name'"
                :option-value="'name'"
                :autocapitalize="autocapitalizeSetting"
                :autofocus="shouldAutofocus"
                placeholder="Transaction name"
                @filter="doFilterTransactionNames"
                @new-value="doAddValue"
              />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <input-currency
              v-if="transaction"
              v-model="transaction.amount"
              ref="transactionAmount"
              type="text"
              pattern="[a-z]*"
              inputmode="decimal"
              step="0.01"
              input-id="input-amount"
              placeholder="Amount"
            />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
              <q-input
                v-if="transaction"
                v-model="transaction.transactionDate"
                ref="transactionDate"
                class="form-item"
                type="datetime-local"
                :input-id="`input-date`"
                placeholder="Date of transaction"
              />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-item-label>
              {{ account.accountType.depositName }}?
            </q-item-label>
          </q-item-section>
          <q-item-section avatar>
            <q-toggle
              v-if="transaction"
              v-model="transactionTypeDeposit"
              />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-item-label>
              Cleared?
            </q-item-label>
          </q-item-section>
          <q-item-section avatar>
            <q-toggle
              v-if="transaction"
              v-model="transaction.cleared"
              :disable="isClearDisabled"
              />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <input-text
              filled
              clickable
              ripple
              v-if="transaction"
              v-model="transaction.notes.note"
              ref="transactionNotes"
              :input-id="`input-notes`"
              placeholder="Notes"
              type="textarea"
            />
          </q-item-section>
        </q-item>
      </q-list>
    </q-form>
    <template v-if="$q.screen.gt.sm">
      <div class="row">
        <div class="col-4"></div>
        <div class="col-8 text-right">
          <q-btn-group
            unelevated
            class="q-mb-lg q-mx-md"
          >
            <q-btn
              outline
              ripple
              icon="close"
              label="cancel"
              @click="$router.go(-1)"
            />
            <q-btn
              ripple
              color="primary"
              icon="done"
              :label="`Save ${(!existingTransaction) ? 'New Transaction' : 'Transaction'}`"
              type="submit"
              @click="doSaveTransaction"
            />
          </q-btn-group>
        </div>
      </div>
    </template>
    <q-btn
      flat
      v-if="existingTransaction"
      color="negative"
      class="full-width q-mt-lg"
      icon="delete"
      label="Delete Transaction"
      @click="doDeleteTransaction"
    />
  </q-page>
</template>

<script>
import api from 'src/api'
import moment from 'moment'

export default {
  name: 'Transaction',
  components: {
    InputText: () => import ('src/components/InputText'),
    InputCurrency: () => import ('src/components/InputCurrency'),
    InputSelect: () => import ('src/components/InputSelect'),
  },
  props: {},
  data() {
    return {
      transaction: null,
      transactionTypeDeposit: false,
      doingNetworkActivity: false,
      transactionNamesList: []
    }
  },
  computed: {
    account() {
      return this.$store.getters.account(this.$route.params.accountId)
    },
    autocapitalizeSetting() {
      return this.$q.platform.is.android ? 'words' : 'on'
    },
    isClearDisabled() {
      if (!this.transaction) {
        return false
      } else {
        return this.transaction.transactionDate > moment().format("YYYY-MM-DDTHH:mm:ss")
      }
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
      return Boolean(this.transaction?.id)
    },
    shouldAutofocus() {
      return !this.existingTransaction && this.transactionNamesList.length > 0
    }
  },
  watch: {
    '$store.getters.latestKey': {
      handler(keyEvent) {
        this.doKeyAction(keyEvent)
      }
    },

    isClearDisabled(v) {
      if (v && this.transaction?.cleared) {
        this.transaction.cleared = false
      }
    },

    transactionTypeDeposit(v) {
      if ('type' in this.transaction) {
        this.transaction.type = v ? 'deposit' : 'withdrawal'
      }
    },

    'transaction.type'(v) {
      this.transactionTypeDeposit = v == 'deposit'
    }
  },
  mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType:'toolbar-save-button',
        clickHandler: this.doSaveTransaction
      },
      end: true
    })
    this.fetchTransactionNames()
    this.getTransaction()
  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'Add')
  },
  methods: {
    async fetchTransactionNames(search = null) {
      try {
        const data = JSON.parse(JSON.stringify(this.$store.getters.transactionNames))
        if (search) {
          this.transactionNamesList = data.filter( i => i.name.toLowerCase().includes(search)).splice(0,10)
        } else {
          this.transactionNamesList = data.splice(0,100)
          this._cleanTransactionNamesList = JSON.parse(JSON.stringify(this.transactionNamesList))
        }
      } catch (error) {
        console.error(error)
        this.$messages.apiError(error)
      }
    },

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
        this.$messages.apiError(error)
      }
    },

    focusTransactionNameField() {
      setTimeout(() => {
        this.$refs.transactionName.$el.querySelector('input').focus()
      },0);
    },

    doDeleteTransaction(){
      this.doingNetworkActivity = true
      this.$messages.confirm("This cannot be undone.")
      .then((confirmDelete) => {
        if (confirmDelete) {
          api.delete(`/transactions/${this.transaction.id}`)
          .then((response) => {
            this.$store.dispatch('getAccounts', true)
            this.$router.go(-1)
            this.doingNetworkActivity = false
          })
          .catch((error) => {
            this.$messages.apiError(error)
            this.doingNetworkActivity = false
          })
        } else {
          this.doingNetworkActivity = false
        }
      })
    },

    doKeyAction($keyEvent) {
      const { target, shiftKey, ctrlKey, altKey, key } = $keyEvent
      const isInput = ['INPUT','TEXTAREA'].includes(target.tagName)

      if (!isInput && shiftKey) {
        switch (key) {
          case 'c':
            this.transaction.cleared = !this.transaction.cleared
            break;
          case 'd':
            this.transactionTypeDeposit = !this.transactionTypeDeposit
            break;
        }
      } else if (!isInput && (ctrlKey || altKey)) {
        switch (key) {
          case 't':
            this.$refs.transactionName.$el.querySelector('[input-id="input-name"]').focus()
            break;
          case 'a':
            this.$refs.transactionAmount.$el.querySelector('.v-money').focus()
            break;
          case 'd':
            this.$refs.transactionDate.$el.querySelector('[input-id="input-date"]').focus()
            break;
          case 'n':
            this.$refs.transactionNotes.$el.querySelector('[input-id="input-notes"]').focus()
            break;
        }
      } else if (key === 'escape') {
        this.$router.go(-1)
      } else if (key === 'enter' && shiftKey) {
        this.doSaveTransaction()
      }
    },

    doAddValue({ val, done }) {
      done(val, 'add-unique')
    },

    async doFilterTransactionNames({ val, update, abort }) {
      if (!val.length) {
        update(() => {
          this.transactionNamesList = this._cleanTransactionNamesList
        })
        return
      }
      if (val.length < 3) {
        abort()
        return
      }

      const needle = val.toLowerCase()
      await this.fetchTransactionNames(needle)
      update()
    },

    async doSaveTransaction() {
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
          this.$store.dispatch('fetchTransactionNames')
          this.$router.go(-1)
          this.doingNetworkActivity = false
        }
      } catch(error) {
        this.$messages.apiError(error)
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
