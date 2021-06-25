<template>
  <q-card flat>
    <q-card-section class="q-ma-md">
      <div class="text-subtitle1">
        Enter your starting Balance
      </div>
      <q-form
        @submit.prevent="doSaveAccount"
        class="q-gutter-md"
      >
        <div class="row">
          <div class="col-8">
            <input-currency
              v-model="newStartingBalance"
              ref="newStartingBalance"
              type="text"
              pattern="[a-z]*"
              inputmode="decimal"
              step="0.01"
              input-id="input-amount"
              placeholder="Amount"
            />
          </div>
          <div class="col-4">
            <q-btn @click="doSaveAccount" type="submit" color="primary" class="full-width">
              Save
            </q-btn>
          </div>
        </div>
      </q-form>
    </q-card-section>
  </q-card>
</template>

<script>
import api from 'src/api'

export default {
  name: "StartingBalnace",
  components: {
    InputCurrency: () => import ('src/components/InputCurrency'),
  },
  props: {
    account: Object,
  },
  data() {
    return {
      newStartingBalance: 0
    }
  },
  computed: {
    currencySymbol() {
      return window.currencySymbol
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
  },
  methods: {
    async doSaveAccount() {
      try {
        let account = Object.assign({},this.$props.account)
        account.startingBalance = Number(this.newStartingBalance)
        await api.put(`/accounts/${account.id}`, account)
        this.$emit('starting-balance-updated')
        this.newStartingBalance = null;
      } catch(error) {
        console.error(error)
        //
      }
    }
  },
}

</script>
