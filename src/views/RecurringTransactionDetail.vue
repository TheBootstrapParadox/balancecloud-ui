<script setup lang="ts">
import {
  ref,
  reactive,
  computed,
  inject,
  onMounted,
  onBeforeUnmount
} from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import { useRecurringTransactionsStore } from 'src/stores/recurringTransactionsStore';
import { useTransactionsStore } from 'src/stores/transactionsStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { frequencyPhrase } from 'src/utils/frequency';
import type { RecurringTransaction, IteratorType, TransactionName } from 'src/types/models';
import { TransactionType, IteratorType as IteratorTypeEnum } from 'src/types/models';
import type { Messages } from 'src/utils/messages';
import { AxiosError } from 'axios';
import { DateTime } from 'luxon';
import api from 'src/api';

type FormState = {
  form: RecurringTransaction | null;
  isDeposit: boolean;
  doingNetworkActivity: boolean;
};

const $router = useRouter();
const $route = useRoute();
const $q = useQuasar();
const transactionsStore = useTransactionsStore();
const accountsStore = useAccountsStore();
const toolbarStore = useToolbarStore();
const $messages = inject<Messages>('messages');
const recurringStore = useRecurringTransactionsStore();

const state = reactive<FormState>({
  form: null,
  isDeposit: false,
  doingNetworkActivity: false
});

const isEditing = computed(() => !!state.form?.id);

const iteratorOptions = computed(() => [
  { label: 'day(s)', value: IteratorTypeEnum.daily },
  { label: 'week(s)', value: IteratorTypeEnum.weekly },
  { label: 'month(s)', value: IteratorTypeEnum.monthly },
  { label: 'year(s)', value: IteratorTypeEnum.yearly }
]);

const frequencyPhraseText = computed(() => {
  if (!state.form) return '';
  return frequencyPhrase(state.form.frequency, state.form.iterator, state.form.start);
});

const saveButtonLabel = computed(() => {
  return isEditing.value ? 'Save' : 'Save Recurring Transaction';
});

async function doSave() {
  if (state.doingNetworkActivity || !state.form) return;

  state.doingNetworkActivity = true;
  state.form.type = state.isDeposit ? TransactionType.deposit : TransactionType.withdrawal;

  // Resolve transactionNameId: prefer existing id, then look up by name in the store
  const transactionNamesInStore = transactionsStore.transactionNames as TransactionName[];
  const matchedTransactionName = transactionNamesInStore.find(
    (tn) => tn.name.toLowerCase() === state.form!.name.toLowerCase()
  );
  const transactionNameId = state.form.transactionNameId ?? matchedTransactionName?.id;

  // If no id resolved, send transactionName as a string for the backend to convert
  const payload = {
    ...state.form,
    transactionNameId,
    transactionName: transactionNameId ? undefined : state.form.name,
  } as RecurringTransaction;

  try {
    if (isEditing.value) {
      await recurringStore.update(payload);
    } else {
      await recurringStore.create(payload);
    }
    $router.go(-1);
  } catch (error) {
    $messages.apiError(error as AxiosError<unknown>);
  } finally {
    state.doingNetworkActivity = false;
  }
}

function doDelete() {
  if (!isEditing.value || !state.form) return;

  state.doingNetworkActivity = true;
  $messages.confirm('This cannot be undone.').then(async (confirmed) => {
    if (confirmed) {
      try {
        await recurringStore.remove(state.form!.id);
        $router.go(-1);
      } catch (error) {
        $messages.apiError(error as AxiosError<unknown>);
      } finally {
        state.doingNetworkActivity = false;
      }
    } else {
      state.doingNetworkActivity = false;
    }
  });
}

onMounted(async () => {
  try {
    if ($route.params.recurringTransactionId) {
      // Edit mode
      const { data } = await api.get(`/recurring-transactions/${$route.params.recurringTransactionId}`);
      state.form = data;
      state.isDeposit = data.type === TransactionType.deposit;
    } else if ($route.query.transactionId) {
      // Pre-populate from single transaction
      const { data } = await api.get(`/transactions/${$route.query.transactionId}?with=notes`);
      state.form = {
        id: '',
        name: data.name || '',
        accountId: data.accountId,
        amount: data.amount,
        type: data.type,
        cleared: data.cleared,
        frequency: 1,
        iterator: IteratorTypeEnum.monthly,
        createPriorToIterator: 0,
        start: DateTime.now().toFormat("yyyy-MM-dd'T'HH:mm:ss"),
        end: null,
        lastRun: null
      };
      state.isDeposit = data.type === TransactionType.deposit;
    } else {
      // New blank form
      state.form = {
        id: '',
        name: '',
        accountId: accountsStore.accounts[0]?.id || '',
        amount: 0,
        type: TransactionType.withdrawal,
        cleared: false,
        frequency: 1,
        iterator: IteratorTypeEnum.monthly,
        createPriorToIterator: 0,
        start: DateTime.now().toFormat("yyyy-MM-dd'T'HH:mm:ss"),
        end: null,
        lastRun: null
      };
      state.isDeposit = false;
    }

    if ($q.screen.lt.md) {
      toolbarStore.addToolbarActionButton({
        button: {
          name: 'Save',
          icon: 'done',
          dataButtonType: 'toolbar-save-button',
          clickHandler: doSave
        },
        end: true
      });
    }
  } catch (error) {
    $messages.apiError(error as AxiosError<unknown>);
  }
});

onBeforeUnmount(() => {
  if ($q.screen.lt.md) {
    toolbarStore.removeToolbarActionButton('Save');
  }
});
</script>

<template>
  <q-page class="recurring-transaction-detail">
    <q-form v-if="state.form" @submit="doSave">
      <q-list>
        <!-- Title -->
        <q-item>
          <q-item-section>
            <input-text
              v-model="state.form.name"
              placeholder="Title"
              class="form-item"
            />
          </q-item-section>
        </q-item>

        <!-- Transaction Name -->
        <q-item>
          <q-item-section>
            <input-transaction-name
              v-model="state.form.name"
              :autofocus="!isEditing"
            />
          </q-item-section>
        </q-item>

        <!-- Account -->
        <q-item>
          <q-item-section>
            <input-select
              v-model="state.form.accountId"
              :options="accountsStore.accounts"
              :option-label="'name'"
              :option-value="'id'"
              placeholder="Account"
            />
          </q-item-section>
        </q-item>

        <!-- Amount -->
        <q-item>
          <q-item-section>
            <input-currency
              v-model="state.form.amount"
              placeholder="Amount"
            />
          </q-item-section>
        </q-item>

        <!-- Start -->
        <q-item>
          <q-item-section>
            <input-date
              v-model="state.form.start"
              placeholder="Start"
              class="form-item"
            />
          </q-item-section>
        </q-item>

        <!-- End -->
        <q-item>
          <q-item-section>
            <input-date
              v-model="state.form.end"
              placeholder="End"
              class="form-item"
              clearable
            />
          </q-item-section>
        </q-item>

        <!-- Frequency -->
        <q-item>
          <q-item-section>
            <q-item-label>Frequency</q-item-label>
            <div class="row q-gutter-md q-mt-xs">
              <input-number
                v-model="state.form.frequency"
                :min="1"
                placeholder="Every"
                class="col-xs-6"
                dense
              />
              <input-select
                v-model="state.form.iterator"
                :options="iteratorOptions"
                :option-label="'label'"
                :option-value="'value'"
                class="col-xs-6"
                dense
              />
            </div>
            <q-item-label caption class="q-mt-md">{{ frequencyPhraseText }}</q-item-label>
          </q-item-section>
        </q-item>

        <!-- Days Before Date -->
        <q-item>
          <q-item-section>
            <input-number
              v-model="state.form.createPriorToIterator"
              :min="0"
              placeholder="Days before date to create transaction"
              class="form-item"
            />
          </q-item-section>
        </q-item>

        <!-- Type: Deposit or Withdrawal -->
        <input-transaction-type v-model="state.isDeposit" />
      </q-list>

      <!-- Action Buttons -->
      <div class="row">
        <div class="col-4 col-xs-0"></div>
        <div class="col-8 col-xs-12 col-8-md text-right">
          <q-btn-group
            :spread="$q.screen.lt.md"
            unelevated
            class="q-mt-md q-mx-md"
          >
            <q-btn
              flat
              color="info"
              icon="close"
              label="cancel"
              @click="$router.back()"
            />
            <q-btn
              flat
              color="primary"
              :icon="isEditing ? 'done' : 'add'"
              :label="saveButtonLabel"
              type="submit"
            />
          </q-btn-group>
        </div>
      </div>

      <!-- Delete Button (Edit only) -->
      <q-btn
        v-if="isEditing"
        flat
        color="negative"
        class="full-width q-mt-lg"
        icon="delete"
        label="Delete Recurring Transaction"
        @click="doDelete"
      />
    </q-form>

    <!-- Loading State -->
    <q-list v-else>
      <q-item v-for="n in 8" :key="n">
        <q-item-section>
          <q-skeleton />
        </q-item-section>
      </q-item>
    </q-list>
  </q-page>
</template>

<style lang="scss">
.recurring-transaction-detail {
  .form-item {
    width: 100%;
  }
}
</style>
