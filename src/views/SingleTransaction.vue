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
                v-model="transaction.name"
                use-input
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
              ref="transactionAmount"
              v-model="transaction.amount"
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
                ref="transactionDate"
                v-model="transaction.transactionDate"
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
              v-if="transaction && transaction.notes"
              ref="transactionNotes"
              v-model="transaction.notes.note"
              filled
              clickable
              ripple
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
      v-if="existingTransaction"
      flat
      color="negative"
      class="full-width q-mt-lg"
      icon="delete"
      label="Delete Transaction"
      @click="doDeleteTransaction"
    />
  </q-page>
</template>

<script>
import api from 'src/api';
import { DateTime } from 'luxon';

export default {
  name: 'SingleTransaction',
  components: {
    InputText: () => import('src/components/InputText'),
    InputCurrency: () => import('src/components/InputCurrency'),
    InputSelect: () => import('src/components/InputSelect')
  },
  props: {},
  data() {
    return {
      transaction: null,
      transactionTypeDeposit: false,
      doingNetworkActivity: false,
      transactionNamesList: []
    };
  },
  computed: {
    account() {
      return this.$store.getters.account(this.$route.params.accountId);
    },
    autocapitalizeSetting() {
      return this.$q.platform.is.android ? 'words' : 'on';
    },
    isClearDisabled() {
      if (!this.transaction) {
        return false;
      }
      return this.transaction.transactionDate > DateTime.now().toString();
    },
    vCurrencyOptions() {
      return {
        locale: 'en-US',
        currency: {
          prefix: window.currencySymbol
        },
        autoDecimalMode: true,
        distractionFree: false,
        allowNegative: false
      };
    },
    existingTransaction() {
      return Boolean(this.transaction?.id);
    },
    shouldAutofocus() {
      return !this.existingTransaction && this.transactionNamesList.length > 0;
    }
  },
  watch: {
    '$store.getters.latestKey': {
      handler(keyEvent) {
        this.doKeyAction(keyEvent);
      }
    },

    isClearDisabled(v) {
      if (v && this.transaction?.cleared) {
        this.transaction.cleared = false;
      }
    },

    transactionTypeDeposit(v) {
      if ('type' in this.transaction) {
        this.transaction.type = v ? 'deposit' : 'withdrawal';
      }
    },

    'transaction.type': {
      handler(v) {
        this.transactionTypeDeposit = (v === 'deposit');
      }
    }
  },
  mounted() {
    this.showBanner(true);
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType: 'toolbar-save-button',
        clickHandler: this.doSaveTransaction
      },
      end: true
    });
    this.fetchTransactionNames();
    this.getTransaction();
  },
  beforeDestroy() {
    // Hide Banner
    if (this.$store.getters.isCordova) {
      try {
        this.$store.dispatch('hideBanner');
      } catch (error) {
        console.error(error);
      }
    }
  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'Add');
  },
  methods: {
    showBanner(force = false) {
      if (force || this.bannerTimer + (1000 * 60) < new Date()) {
        if (this.$q.platform.is.cordova) {
          this.$store.dispatch('showBanner');
        }
        this.bannerTimer = new Date();
      }
    },

    async fetchTransactionNames(search = null) {
      try {
        const data = JSON.parse(JSON.stringify(this.$store.getters.transactionNames));
        if (search) {
          this.transactionNamesList = data
            .filter((i) => i.name.toLowerCase().includes(search))
            .splice(0, 10);
        } else {
          this.transactionNamesList = data.splice(0, 100);
          this._cleanTransactionNamesList = JSON.parse(JSON.stringify(this.transactionNamesList));
        }
      } catch (error) {
        console.error(error);
        this.$messages.apiError(error);
      }
    },

    async getTransaction() {
      try {
        if (this.$route.params.transactionId) {
          this.doingNetworkActivity = true;
          const response = await api.get(`/transactions/${this.$route.params.transactionId}?with=notes`);
          this.doingNetworkActivity = false;
          this.transaction = response.data;
          this.transaction.transactionDate = DateTime
            .fromSQL(this.transaction.transactionDate, { zone: 'UTC' })
            .toLocal()
            .toFormat("yyyy-MM-dd'T'HH:mm:ss");
        } else {
          this.transaction = {
            id: 0,
            accountId: this.$route.params.accountId,
            name: null,
            type: 'withdrawal',
            transactionDate: DateTime
              .now()
              .toFormat("yyyy-MM-dd'T'HH:mm:ss"),
            amount: 0.00,
            cleared: false
          };
          this.focusTransactionNameField();
        }
        if (!this.transaction.notes) {
          this.transaction.notes = {
            note: ''
          };
        }
      } catch (error) {
        console.error(error);
        this.doingNetworkActivity = false;
        this.$messages.apiError(error);
      }
    },

    focusTransactionNameField() {
      setTimeout(() => {
        this.$refs.transactionName.$el.querySelector('input').focus();
      }, 0);
    },

    doDeleteTransaction() {
      this.doingNetworkActivity = true;
      this.$messages.confirm('This cannot be undone.')
        .then((confirmDelete) => {
          if (confirmDelete) {
            api.delete(`/transactions/${this.transaction.id}`)
              .then(() => {
                this.$store.dispatch('getAccounts', true);
                this.$router.go(-1);
                this.doingNetworkActivity = false;
              })
              .catch((error) => {
                this.$messages.apiError(error);
                this.doingNetworkActivity = false;
              });
          } else {
            this.doingNetworkActivity = false;
          }
        });
    },

    doKeyAction($keyEvent) {
      const {
        target, shiftKey, ctrlKey, altKey, key
      } = $keyEvent;
      const isInput = ['INPUT', 'TEXTAREA'].includes(target.tagName);

      if (!isInput && shiftKey) {
        switch (key) {
          case 'c':
            this.transaction.cleared = !this.transaction.cleared;
            break;
          case 'd':
            this.transactionTypeDeposit = !this.transactionTypeDeposit;
            break;
          default:
            break;
        }
      } else if (!isInput && (ctrlKey || altKey)) {
        switch (key) {
          case 't':
            this.$refs.transactionName.$el.querySelector('[input-id="input-name"]').focus();
            break;
          case 'a':
            this.$refs.transactionAmount.$el.querySelector('.v-money').focus();
            break;
          case 'd':
            this.$refs.transactionDate.$el.querySelector('[input-id="input-date"]').focus();
            break;
          case 'n':
            this.$refs.transactionNotes.$el.querySelector('[input-id="input-notes"]').focus();
            break;
          default:
            break;
        }
      } else if (key === 'escape') {
        this.$router.go(-1);
      } else if (key === 'enter' && shiftKey) {
        this.doSaveTransaction();
      }
    },

    doAddValue({ val, done }) {
      done(val, 'add-unique');
    },

    async doFilterTransactionNames({ val, update, abort }) {
      if (!val.length) {
        update(() => {
          this.transactionNamesList = this._cleanTransactionNamesList;
        });
        return;
      }
      if (val.length < 3) {
        abort();
        return;
      }

      const needle = val.toLowerCase();
      await this.fetchTransactionNames(needle);
      update();
    },

    async doSaveTransaction() {
      if (this.doingNetworkActivity) {
        return;
      }
      this.doingNetworkActivity = true;
      let response;
      const transaction = { ...this.transaction };
      if (!transaction.name) {
        transaction.name = transaction.type;
      }
      transaction.name = transaction.name.trim();
      transaction.transactionDate = DateTime.fromISO(transaction.transactionDate)
        .toUTC().toFormat("yyyy-MM-dd'T'HH:mm:ss");
      transaction.amount = Number(String(transaction.amount).replace(/[^.\d]*/g, ''));

      // Validate notes:
      if (!transaction.notes?.note) {
        delete transaction.notes;
      }
      try {
        if (this.transaction.id) {
          response = await api.put(`/transactions/${this.transaction.id}`, transaction);
        } else {
          response = await api.post('/transactions', transaction);
        }
        if (response.status >= 200 && response.status < 299) {
          this.$store.dispatch('getAccounts', true);
          this.$store.dispatch('fetchTransactionNames');
          this.$router.go(-1);
          this.doingNetworkActivity = false;
        }
      } catch (error) {
        this.$messages.apiError(error);
        this.doingNetworkActivity = false;
      }
    }
  }
};
</script>

<style lang="scss">
  .transactions {
    .form-item {
      width: 100%;
    }

    .danger {
      margin-top: 1rem;
    }
  }
</style>
