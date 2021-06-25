<template>
  <q-slide-item
    :left-color="transaction.cleared ? 'warning' : 'green'"
    :right-color="'red'"
    @click="$emit('transaction-clicked', transaction.id)"
    @left="doClearTransaction"
    @right="doDeleteTransaction"
  >
    <template v-slot:left v-if="!futureTransaction">
      <q-icon :name="transaction.cleared ? 'block' : 'done'" />
    </template>
    <template v-slot:right>
      <q-icon :name="'delete'" />
    </template>

    <q-item
      :class="['transaction',currentOrFuture,cleared]"
      class="q-py-md"
    >
      <q-item-section>
        <q-item-label :lines="1" class="text-body1">
          {{ transaction.name }}
        </q-item-label>
        <q-item-label caption>
          {{ transaction.transactionDate | date }}
          <!-- <span v-if="transaction.cleared">| cleared</span> -->
        </q-item-label>
      </q-item-section>

      <q-item-section side>
        <span :class="[transaction.type]">{{ transaction.amount | toCurrency }}</span>
      </q-item-section>
    </q-item>
  </q-slide-item>
</template>

<script>
import moment from 'moment'

export default {
  name: 'TransactionListItem',
  props: {
    transaction: Object
  },
  computed: {
    futureTransaction() {
      return moment.utc(this.transaction.transactionDate) > moment.utc()
    },
    currentOrFuture() {
      return this.futureTransaction ? 'future' : 'current'
    },
    cleared() {
      return this.transaction.cleared ? 'cleared' : null
    }
  },
  methods: {
    doClearTransaction({reset}) {
      reset()
      this.$emit('transaction-cleared', this.transaction.id)
    },

    doDeleteTransaction({reset}) {
      reset()
      this.$emit('transaction-deleted', this.transaction.id)
    }
  }
}
</script>

<style lang="scss">
.transaction {

  $future: transparentize(#ddd, 0.5);
  $current: #fff;
  $cleared: transparentize($primary, 0.75);

  &.future {
    background-color: $future;
  }

  &.future.cleared {
    background-color:mix($future, $cleared);
  }

  &.current {
    background-color: $current;
  }

  &.current.cleared {
    background-color:mix( $current, $cleared);
  }

}
</style>
