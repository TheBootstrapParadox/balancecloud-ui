<script setup lang="ts">
import {
  ref,
  computed,
  inject,
  onMounted,
  onBeforeUnmount
} from 'vue';
import { useRouter } from 'vue-router';
import type { AxiosError } from 'axios';
import Card from 'primevue/card';
import Skeleton from 'primevue/skeleton';
import { Screen } from 'src/ui/screen';
import AppButton from 'src/components/ui/AppButton.vue';
import { useRecurringTransactionsStore } from 'src/stores/recurringTransactionsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { frequencyPhrase } from 'src/utils/frequency';
import { toCurrency } from 'src/utils/filters';
import type { Messages } from 'src/utils/messages';
import { DateTime } from 'luxon';

const $router = useRouter();
const toolbarStore = useToolbarStore();
const accountsStore = useAccountsStore();
const $messages = inject<Messages>('messages');
const recurringStore = useRecurringTransactionsStore();

const isReady = ref(false);
const loadFailed = ref(false);

const recurringTransactions = computed(() => recurringStore.all);

function doCreate() {
  $router.push('/app/recurring-transactions/transactions/');
}

function doEdit(id: string) {
  $router.push(`/app/recurring-transactions/transactions/${id}`);
}

onMounted(async () => {
  try {
    await recurringStore.fetchAll();
  } catch (error) {
    loadFailed.value = true;
    $messages.apiError(error as AxiosError);
  } finally {
    isReady.value = true;
  }

  if (Screen.lt.md) {
    toolbarStore.addToolbarActionButton({
      button: {
        name: 'Add',
        icon: 'add',
        dataButtonType: 'toolbar-add-button',
        clickHandler: doCreate
      },
      end: true
    });
  }
});

onBeforeUnmount(() => {
  if (Screen.lt.md) {
    toolbarStore.removeToolbarActionButton('Add');
  }
});
</script>

<template>
  <div class="page recurring-transactions-list">
    <div v-if="isReady && recurringTransactions.length > 0" class="list">
      <div
        v-for="rt in recurringTransactions"
        :key="rt.id"
        v-ripple
        class="item item--clickable"
        role="button"
        tabindex="0"
        @click="doEdit(rt.id)"
        @keyup.enter="doEdit(rt.id)"
      >
        <div class="item__section">
          <div class="item__label text-bold">{{ rt.name }}</div>
          <div class="item__label item__label--caption">{{ rt.transactionName?.name }}</div>
          <div class="item__label item__label--caption">{{ frequencyPhrase(rt.frequency, rt.iterator, rt.start) }}</div>
          <div class="item__label item__label--caption">
            {{ accountsStore.account(rt.accountId)?.name }} - {{ toCurrency(rt.amount) }}
          </div>
          <div v-if="rt.start || rt.end" class="item__label item__label--caption">
            {{ rt.start ? DateTime.fromISO(rt.start).toFormat('MMM d, yyyy') : '' }}
            <span v-if="rt.end">– {{ DateTime.fromISO(rt.end).toFormat('MMM d, yyyy') }}</span>
          </div>
        </div>
      </div>
    </div>

    <Card v-if="isReady && loadFailed" class="empty">
      <template #content>
        <div class="subtitle text-center">Recurring transactions could not be loaded</div>
      </template>
    </Card>
    <Card v-else-if="isReady && recurringTransactions.length === 0" class="empty">
      <template #content>
        <div class="subtitle text-center">No recurring transactions</div>
        <div class="text-center">
          <AppButton
            data-testid="create-first-recurring"
            color="primary"
            icon="add"
            label="Add a recurring transaction"
            @click="doCreate"
          />
        </div>
      </template>
    </Card>

    <div v-if="!isReady" class="list">
      <div v-for="n in 5" :key="n" class="item">
        <div class="item__section">
          <Skeleton class="skeleton--text" />
        </div>
      </div>
    </div>

    <AppButton
      v-if="isReady"
      fab
      icon="add"
      color="primary"
      aria-label="New recurring transaction"
      @click="doCreate"
    />
  </div>
</template>
