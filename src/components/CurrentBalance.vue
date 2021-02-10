<template>
  <span>
    Current Balance: <span :class="amountClass">{{ account.balance.amount | toCurrency }}</span>
    <template v-if="account.balance.amount != account.balance.futureAmount && showFuture">
      <br/>
      Total Balance: <span :class="amountClass">{{ account.balance.futureAmount | toCurrency }}</span>
    </template>
  </span>
</template>

<script>
export default {
  name: 'CurrentBalance',
  props: {
    account: Object
  },
  computed: {
    amountClass() {
      let amountClass = 'black'
      if (this.account) {
        const negativeIsRed = this.account.accountType.name != 'Credit'
        if (this.account.balance.amount < 0) {
          amountClass = 'red'
        }
      }
      return amountClass
    },
    showFuture() {
      return this.$store.getters.setting('showFuture')
    }
  }
}
</script>

<style lang="scss">
</style>
