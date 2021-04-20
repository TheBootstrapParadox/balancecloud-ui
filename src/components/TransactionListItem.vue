<template>
  <v-ons-list-item
  tappable
  modifier="chevron"
  :class="['transaction',currentOrFuture]"
  @click="() => $emit('transaction-clicked')"
>
  <div class="center">
    <span class="list-item__title transaction-name">
      {{ transaction.name }}
    </span>
    <span class="list-item__subtitle transaction-date">
      {{ transaction.transactionDate | date }}
      <span v-if="transaction.cleared">| cleared</span>
    </span>
  </div>
  <div class="right">
    <span :class="[transaction.type]">{{ transaction.amount | toCurrency }}</span>
  </div>
</v-ons-list-item>
</template>

<script>
import moment from 'moment'

export default {
  name: 'TransactionListItem',
  props: {
    transaction: Object
  },
  computed: {
    currentOrFuture() {
      console.log()
      return moment.utc(this.transaction.transactionDate) > moment.utc() ? 'future' : 'current'
    }
  }
}
</script>

<style lang="scss">
.transaction {

  &.future {
    background-color:#eeeeee;
    opacity:0.75;
  }

  &.current {
    background-color:#ffffff;
  }
}
</style>
