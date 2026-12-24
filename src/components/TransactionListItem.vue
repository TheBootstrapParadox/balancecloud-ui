<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { isInFuture } from 'src/utils/isfuture';
import { toDate, toCurrency } from 'src/utils/filters';

import type { Uuid, Transaction } from 'src/types/models';
import Checkbox from 'primevue/checkbox';
import SwipeItem from './ui/SwipeItem.vue';
import AppIcon from './ui/AppIcon.vue';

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
  <SwipeItem
    :left-color="transaction.cleared ? 'warning' : 'positive'"
    right-color="negative"
    @click="doHandleClick"
    @left="doClearTransaction"
    @right="doDeleteTransaction"
  >
    <template v-if="!isFutureTransaction" #left>
      <AppIcon :name="transaction.cleared ? 'block' : 'done'" />
    </template>
    <template #right>
      <AppIcon name="delete" />
    </template>

    <div :class="['item', 'item--clickable', 'item--tall', 'transaction', currentOrFuture, clearedOrNot]">
      <Transition name="expand">
        <div v-show="clearMode" class="item__section item__section--thumbnail" @click.stop>
          <Checkbox
            v-model="checked"
            binary
            :pt="{ input: { 'aria-checked': String(checked), role: 'checkbox' } }"
            :aria-label="`Select ${transaction.name}`"
          />
        </div>
      </Transition>
      <div class="item__section">
        <div class="item__label item__label--line item__label--body">
          {{ transaction.name }}
        </div>
        <div class="item__label item__label--line item__label--caption">
          {{ transactionNote }}
        </div>
      </div>

      <div class="item__section item__section--side">
        <span :class="[transaction.type]">{{
          toCurrency(transaction.amount)
        }}</span>
        <span class="transaction-date">{{
          toDate(transaction.transactionDate)
        }}</span>
      </div>
    </div>
  </SwipeItem>
</template>

<style>
.transaction {
  /*
  --transaction-list-item-current: #ffffff;
  --transaction-list-item-future: #d3d3d3;
  --transaction-list-item-cleared-current: #0a7f01;
  --transaction-list-item-cleared-future: #6fa96a;
*/
  overflow: hidden;
  text-overflow: ellipsis;

  & .transaction-date {
    font-size: 12px;
    color: var(--muted);
  }

  &.future {
    background-color: var(--transaction-list-item-future);
  }

  &.current {
    background-color: var(--transaction-list-item-current);
  }

  &.current.cleared {
    background-color: var(--transaction-list-item-cleared-current);
    /* White on the green row is 5.2:1; the black, red and grey text is not legible on it. */
    color: #fff;
    & .withdrawal,
    & .deposit,
    & .item__label--caption,
    & .transaction-date {
      color: #fff;
    }
  }
}
</style>
