<template>
  <q-slide-item
    :left-color="transaction.cleared ? 'warning' : 'green'"
    :right-color="'red'"
    @click="$emit('transaction-clicked', transaction.id)"
    @left="doClearTransaction"
    @right="doDeleteTransaction"
  >
    <template v-if="!futureTransaction" #left>
      <q-icon :name="transaction.cleared ? 'block' : 'done'" />
    </template>
    <template #right>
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
import moment from 'moment';

export default {
  name: 'TransactionListItem',
  props: {
    transaction: { type: Object, required: true },
  },
  computed: {
    futureTransaction() {
      return moment.utc(this.transaction.transactionDate) > moment.utc();
    },
    currentOrFuture() {
      return this.futureTransaction ? 'future' : 'current';
    },
    cleared() {
      return this.transaction.cleared ? 'cleared' : null;
    },
  },
  methods: {
    doClearTransaction({ reset }) {
      reset();
      this.$emit('transaction-cleared', this.transaction.id);
    },

    doDeleteTransaction({ reset }) {
      reset();
      this.$emit('transaction-deleted', this.transaction.id);
    },
  },
};
</script>

<style lang="scss">
.transaction {
/*-moz-animation:
  --transaction-list-item-current: #ffffff;
  --transaction-list-item-future: #d3d3d3;
  --transaction-list-item-cleared-current: #0a7f01;
  --transaction-list-item-cleared-future: #6fa96a;
*/
  &.future {
    background-color: var(--transaction-list-item-future);
  }

  &.future.cleared {
    background-color: var(--transaction-list-item-cleared-future);
  }

  &.current {
    background-color: var(--transaction-list-item-current);
  }

  &.current.cleared {
    background-color: var(--transaction-list-item-cleared-current);
  }

}
</style>
