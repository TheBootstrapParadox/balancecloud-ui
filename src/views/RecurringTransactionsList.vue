<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  inject
} from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { useRecurringTransactionsStore } from 'src/stores/recurringTransactionsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { frequencyPhrase } from 'src/utils/frequency';
import { toCurrency } from 'src/utils/filters';
// import type { Messages } from 'src/utils/messages';
import { DateTime } from 'luxon';

const $router = useRouter();
const $q = useQuasar();
const toolbarStore = useToolbarStore();
const accountsStore = useAccountsStore();
// const $messages = inject<Messages>('messages');
const recurringStore = useRecurringTransactionsStore();

const isReady = ref(false);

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
    // $messages.apiError(error);
    console.error(error);
  } finally {
    isReady.value = true;
  }

  if ($q.screen.lt.md) {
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
  if ($q.screen.lt.md) {
    toolbarStore.removeToolbarActionButton('Add');
  }
});
</script>

<template>
  <q-page class="recurring-transactions-list">
    <q-list v-if="isReady && recurringTransactions.length > 0">
      <q-item
        v-for="rt in recurringTransactions"
        :key="rt.id"
        clickable
        v-ripple
        @click="doEdit(rt.id)"
      >
        <q-item-section>
          <q-item-label class="text-weight-bold">{{ rt.name }}</q-item-label>
          <q-item-label caption>{{ rt.transactionName?.name }}</q-item-label>
          <q-item-label caption>{{ frequencyPhrase(rt.frequency, rt.iterator, rt.start) }}</q-item-label>
          <q-item-label caption>
            {{ accountsStore.account(rt.accountId)?.name }} - {{ toCurrency(rt.amount) }}
          </q-item-label>
          <q-item-label caption v-if="rt.start || rt.end">
            {{ rt.start ? DateTime.fromISO(rt.start).toFormat('MMM d, yyyy') : '' }}
            <span v-if="rt.end">– {{ DateTime.fromISO(rt.end).toFormat('MMM d, yyyy') }}</span>
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-list>

    <q-card v-if="isReady && recurringTransactions.length === 0" flat bordered class="q-ma-md">
      <q-card-section class="text-center q-pa-lg">
        <div class="text-subtitle1">No recurring transactions</div>
      </q-card-section>
    </q-card>

    <q-list v-if="!isReady">
      <q-item v-for="n in 5" :key="n">
        <q-item-section>
          <q-skeleton />
        </q-item-section>
      </q-item>
    </q-list>

    <q-page-sticky v-if="isReady" position="bottom-right" :offset="[18, 18]">
      <q-btn
        fab
        icon="add"
        color="primary"
        @click="doCreate"
      />
    </q-page-sticky>
  </q-page>
</template>
