<script setup lang="ts">
import {
  reactive,
  computed,
  inject,
  onMounted,
  onBeforeUnmount
} from 'vue';
import { useRouter, useRoute } from 'vue-router';
import ButtonGroup from 'primevue/buttongroup';
import Skeleton from 'primevue/skeleton';
import { Screen } from 'src/ui/screen';
import AppButton from 'src/components/ui/AppButton.vue';
import { useRecurringTransactionsStore } from 'src/stores/recurringTransactionsStore';
import { useTransactionsStore } from 'src/stores/transactionsStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { frequencyPhrase } from 'src/utils/frequency';
import type { RecurringTransaction, TransactionName } from 'src/types/models';
import { TransactionType } from 'src/types/models';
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

const selectedAccount = computed(() => (
  state.form?.accountId ? accountsStore.account(state.form.accountId) : undefined
));

const iteratorOptions = computed(() => [
  { label: 'day(s)', value: 'daily' },
  { label: 'week(s)', value: 'weekly' },
  { label: 'month(s)', value: 'monthly' },
  { label: 'year(s)', value: 'yearly' }
]);

const frequencyPhraseText = computed(() => {
  if (!state.form) return '';
  return frequencyPhrase(state.form.frequency, state.form.iterator, state.form.start);
});

const saveButtonLabel = computed(() => (isEditing.value ? 'Save' : 'Save Recurring Transaction'));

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

  const payload = {
    ...state.form,
    transactionNameId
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
  $messages.confirm({
    title: 'Delete recurring transaction?',
    message: `Delete the recurring transaction "${state.form!.name ?? 'this recurring transaction'}"? This cannot be undone.`,
    okLabel: 'Delete recurring transaction'
  }).then(async (confirmed) => {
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
        iterator: 'monthly',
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
        iterator: 'monthly',
        createPriorToIterator: 0,
        start: DateTime.now().toFormat("yyyy-MM-dd'T'HH:mm:ss"),
        end: null,
        lastRun: null
      };
      state.isDeposit = false;
    }

    if (Screen.lt.md) {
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
  if (Screen.lt.md) {
    toolbarStore.removeToolbarActionButton('Save');
  }
});
</script>

<template>
  <div class="page recurring-transaction-detail">
    <form v-if="state.form" @submit.prevent="doSave">
      <div class="list">
        <!-- Transaction Name -->
        <div class="item">
          <div class="item__section">
            <input-transaction-name
              v-model="state.form.name"
              :autofocus="!isEditing"
            />
          </div>
        </div>

        <!-- Account -->
        <div class="item">
          <div class="item__section">
            <input-select
              v-model="state.form.accountId"
              :options="accountsStore.accounts"
              :option-label="'name'"
              :option-value="'id'"
              placeholder="Account"
            />
          </div>
        </div>

        <!-- Amount -->
        <div class="item">
          <div class="item__section">
            <input-currency
              v-model="state.form.amount"
              placeholder="Amount"
            />
          </div>
        </div>

        <!-- Start -->
        <div class="item">
          <div class="item__section">
            <input-date
              v-model="state.form.start"
              placeholder="Start"
              class="form-item"
            />
          </div>
        </div>

        <!-- End -->
        <div class="item">
          <div class="item__section">
            <input-date
              v-model="state.form.end"
              placeholder="End"
              class="form-item"
              clearable
            />
          </div>
        </div>

        <!-- Frequency -->
        <div class="item">
          <div class="item__section">
            <div class="item__label">Frequency</div>
            <div class="columns columns--gap">
              <input-number
                v-model="state.form.frequency"
                :min="1"
                placeholder="Every"
                class="col"
              />
              <input-select
                v-model="state.form.iterator"
                data-testid="frequency-unit"
                :options="iteratorOptions"
                :option-label="'label'"
                :option-value="'value'"
                class="col"
              />
            </div>
            <div class="item__label item__label--caption">{{ frequencyPhraseText }}</div>
          </div>
        </div>

        <!-- Days Before Date -->
        <div class="item">
          <div class="item__section">
            <input-number
              v-model="state.form.createPriorToIterator"
              :min="0"
              placeholder="Days before date to create transaction"
              class="form-item"
            />
          </div>
        </div>

        <!-- Type: Deposit or Withdrawal -->
        <input-transaction-type v-model="state.isDeposit" :account-type="selectedAccount?.accountType" />
      </div>

      <!-- Action Buttons -->
      <div class="actions">
        <ButtonGroup :class="['button-group', { 'button-group--spread': Screen.lt.md }]">
          <AppButton
            flat
            color="info"
            icon="close"
            label="cancel"
            @click="$router.back()"
          />
          <AppButton
            flat
            color="primary"
            :icon="isEditing ? 'done' : 'add'"
            :label="saveButtonLabel"
            type="submit"
          />
        </ButtonGroup>
      </div>

      <!-- Delete Button (Edit only) -->
      <AppButton
        v-if="isEditing"
        flat
        color="negative"
        class="full-width delete-button"
        icon="delete"
        label="Delete Recurring Transaction"
        @click="doDelete"
      />
    </form>

    <!-- Loading State -->
    <div v-else class="list">
      <div v-for="n in 8" :key="n" class="item">
        <div class="item__section">
          <Skeleton class="skeleton--text" />
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.recurring-transaction-detail {
  .form-item {
    width: 100%;
  }
}
</style>
