<template>
  <v-ons-list-item
  tappable
  modifier="chevron"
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
export default {
  name: 'TransactionListItem',
  props: {
    transaction: Object
  },
}
</script>

<style lang="scss">
</style>
