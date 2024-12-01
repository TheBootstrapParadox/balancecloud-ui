<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { isInFuture } from 'src/utils/isfuture';
import { toDate, toCurrency } from 'src/utils/filters';

import type { Uuid, Transaction } from 'src/types/models';

interface SlideEvent {
  reset: () => void;
}

const emit = defineEmits<{
  (e: 'transaction-set', id: Uuid, set: boolean): void;
  (e: 'transaction-clicked', id: string): void;
  (e: 'transaction-cleared', id: string): void;
  (e: 'transaction-deleted', id: string): void;
}>();

const props = defineProps<{
  transaction: Transaction;
  clearMode: boolean;
  clearSet: boolean;
}>();

const checked = ref(props.clearSet);
const isFutureTransaction = computed(() => isInFuture(props.transaction.transactionDate));
const currentOrFuture = computed(() => (isFutureTransaction.value ? 'future' : 'current'));
const clearedOrNot = computed(() => (props.transaction.cleared ? 'cleared' : null));
const transactionNote = computed((): string => {
  const note = props.transaction.notes?.note ?? '\x00';
  return note.length > 60 ? `${note.substring(0, 60)}...` : note;
});

const doHandleClick = () => {
  if (props.clearMode) {
    checked.value = !checked.value;
    return;
  }
  emit('transaction-clicked', props.transaction.id);
};

const doClearTransaction = (details: SlideEvent) => {
  details.reset();
  emit('transaction-cleared', props.transaction.id);
};

const doDeleteTransaction = (details: SlideEvent) => {
  details.reset();
  emit('transaction-deleted', props.transaction.id);
};
watch(() => props.clearSet, (v) => {
  if (!props.clearMode) return;
  checked.value = v;
});
watch(() => checked.value, (v) => {
  if (!props.clearMode) return;
  emit('transaction-set', props.transaction.id, v);
});
watch(() => props.clearMode, (v) => {
  if (!v) checked.value = false;
});
</script>

<template>
  <q-slide-item
    :left-color="transaction.cleared ? 'warning' : 'green'"
    :right-color="'red'"
    @click="doHandleClick"
    @left="doClearTransaction"
    @right="doDeleteTransaction"
  >
    <template v-if="!isFutureTransaction" #left>
      <q-icon :name="transaction.cleared ? 'block' : 'done'" />
    </template>
    <template #right>
      <q-icon :name="'delete'" />
    </template>

    <q-item
      :class="['transaction', currentOrFuture, clearedOrNot]"
      class="q-py-md"
    >
      <q-slide-transition appear>
        <q-item-section v-show="clearMode" thumbnail top>
          <q-checkbox
            v-model="checked"
            :val="transaction.id"
            color="primary"
            dense
            class="q-ml-sm"
          />
        </q-item-section>
      </q-slide-transition>
      <q-item-section>
        <q-item-label :lines="1" class="text-body1">
          {{ transaction.name }}
        </q-item-label>
        <q-item-label :lines="1" caption>
          {{ transactionNote }}
        </q-item-label>
      </q-item-section>

      <q-item-section side>
        <span :class="[transaction.type]">{{
          toCurrency(transaction.amount)
        }}</span>
        <span class="transaction-date">{{
          toDate(transaction.transactionDate)
        }}</span>
      </q-item-section>
    </q-item>
  </q-slide-item>
</template>

<style lang="scss">
.transaction {
  /*
  --transaction-list-item-current: #ffffff;
  --transaction-list-item-future: #d3d3d3;
  --transaction-list-item-cleared-current: #0a7f01;
  --transaction-list-item-cleared-future: #6fa96a;
*/
  overflow: hidden;
  text-overflow: ellipsis;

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
    background-color: var(--transaction-list-item-cleared-future);
    & .withdrawal {
      color: #c00;
    }
    & .transaction-date {
      color: var(--text);
    }
  }
}
</style>
