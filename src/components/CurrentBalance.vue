<template>
  <div class="current-balance left">
    <div @click="allowFuture && (displayFuture = !displayFuture)" class="flexy">
      <span>
        Current Balance:
        <span :class="amountClass">{{ account.balance.amount | toCurrency }}</span>
      </span>
      <div v-if="allowFuture" :class="{chevy:true,future:displayFuture}">
        <i class="fa fa-chevron-right"/>
      </div>
    </div>
    <div v-if="displayFuture">
      <span>
        Total Balance:
        <span :class="futureAmountClass">{{ account.balance.futureAmount | toCurrency }}</span>
      </span>
    </div>
  </div>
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
    futureAmountClass() {
      let amountClass = 'black'
      if (this.account) {
        const negativeIsRed = this.account.accountType.name != 'Credit'
        if (this.account.balance.futureAmount < 0) {
          amountClass = 'red'
        }
      }
      return amountClass
    },
    allowFuture() {
      return this.$store.getters.setting('showFuture') &&
        (this.account.balance.amount != this.account.balance.futureAmount)
    }
  },
  data() {
    return {
      displayFuture: false
    }
  }
}
</script>

<style lang="scss">
.current-balance {

  .black {
    color: #000;
  }
  .red {
    color: #f00;
  }
  .flexy {
    display: flex;
    justify-content: space-between;

    .chevy {
      padding-right: 0.5rem;
      transition: 0.3s all;
      transform: rotateZ(0deg) translate3d(0, 0, 0);

      &.future {
        transform:rotateZ(90deg) translate3d(0.25rem, 0.25rem, 0.25rem);
      }
    }
  }
}
</style>
