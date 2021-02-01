<template>
  <v-ons-card>
    <div class="title">
      Enter your starting Balance
    </div>
    <div class="content">
      <ons-input
        type="text"
        pattern="[a-z]*"
        inputmode="decimal"
        step="0.01"
        input-id="input-amount"
        :placeholder="currencySymbol"
        class="form-item"
      >
        <input
          id="input-amount"
          v-model="newStartingBalance"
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
      <v-ons-button @click="doSaveAccount" style="width: 100%;">
        Save
      </v-ons-button>
    </div>
  </v-ons-card>
</template>

<script>
import api from "@/api"
import { CurrencyDirective } from 'vue-currency-input'

export default {
  name: "StartingBalnace",
  directives: {
    currency: CurrencyDirective
  },
  props: {
    account: Object,
  },
  data() {
    return {
      newStartingBalance: null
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
        account.startingBalance = Number(this.newStartingBalance.replace(/[^\d]*/,''))
        console.log(JSON.parse(JSON.stringify(account)))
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
