<template>
  <q-card class="current-balance">
    <q-card-section>
      <template v-if="account && account.balance">
        <div class="row">
          <div class="col">
            Current Balance:
            <span :class="amountClass">{{ account.balance.amount | toCurrency }}</span>
          </div>
          <template v-if="allowFuture">
            <div class="col">
              Total Balance:
              <template v-if="account && account.balance">
                <span :class="futureAmountClass">{{ account.balance.futureAmount | toCurrency }}</span>
                </template>
                <template v-else>
                  <q-skeleton type="rect" />
                </template>
            </div>
          </template>
        </div>
      </template>
      <template v-else>
        <q-skeleton type="rect" />
      </template>
    </q-card-section>
  </q-card>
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
        const negativeIsRed = this.account?.accountType.name != 'Credit'
        if (this.account.balance.amount < 0) {
          amountClass = 'red'
        }
      }
      return amountClass
    },
    futureAmountClass() {
      let amountClass = 'black'
      if (this.account) {
        const negativeIsRed = this.account?.accountType.name != 'Credit'
        if (this.account?.balance.futureAmount < 0) {
          amountClass = 'red'
        }
      }
      return amountClass
    },
    showFuture() {
      return true
      return this.$store.getters.setting('showFuture')
    },
    futureBalance() {
      return this.account?.balance.amount != this.account?.balance.futureAmount
    },
    allowFuture() {
      return this.showFuture && this.futureBalance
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
  position: sticky;
  top: 50px;
  z-index: 5;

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
.electron .current-balance {
  top: 32px;
}
</style>
