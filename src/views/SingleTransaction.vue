<script setup lang="ts">
import {
  inject,
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick
} from 'vue';
import { useRouter, useRoute } from 'vue-router';
import ButtonGroup from 'primevue/buttongroup';
import Skeleton from 'primevue/skeleton';
import ToggleSwitch from 'primevue/toggleswitch';
import { Screen } from 'src/ui/screen';
import AppButton from 'src/components/ui/AppButton.vue';
import { DateTime } from 'luxon';

import type { Transaction } from 'src/types/models';
import { TransactionType } from 'src/types/models';
import api from 'src/api';
import type { Messages } from 'src/utils/messages';
import { AxiosError } from 'axios';
import { db } from 'src/services/localDb';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSyncStore } from 'src/stores/syncStore';
import { useTransactionsStore } from 'src/stores/transactionsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

// TYPE DEFINITIONS
type SingleTransactionState = {
  transaction: Transaction;
  transactionTypeDeposit: boolean;
  doingNetworkActivity: boolean;
};

// INJECTIONS
const accountsStore = useAccountsStore();
const syncStore = useSyncStore();
const transactionsStore = useTransactionsStore();
const toolbarStore = useToolbarStore();
const keyeventsStore = useKeyeventsStore();
const $router = useRouter();
const $route = useRoute();
const $messages = inject<Messages>('messages');

// PROPS / EMITS

// VM VARIABLES
const transactionAccount = ref<HTMLInputElement>();
const transactionAmount = ref<HTMLInputElement>();
const transactionNotes = ref<HTMLInputElement>();

const state = reactive<SingleTransactionState>({
  transaction: null,
  transactionTypeDeposit: false,
  doingNetworkActivity: false
});

const account = computed(() => accountsStore.account($route.params.accountId));
const isClearDisabled = computed(() => (!state.transaction
  ? false
  : state.transaction.transactionDate > DateTime.now().toString()));
const existingTransaction = computed(() => !!state.transaction?.id);
const shouldAutofocus = computed(
  () => !existingTransaction.value
);

watch(
  () => keyeventsStore.latestKey,
  () => {
    doKeyAction(keyeventsStore.latestKey);
  }
);

watch(
  () => isClearDisabled.value,
  () => {
    if (isClearDisabled.value && state.transaction?.cleared) {
      state.transaction.cleared = false;
    }
  }
);

watch(
  () => state.transactionTypeDeposit,
  () => {
    if ('type' in state.transaction) {
      state.transaction.type = state.transactionTypeDeposit
        ? TransactionType.deposit
        : TransactionType.withdrawal;
    }
  }
);

watch(
  () => state.transaction?.type,
  () => {
    state.transactionTypeDeposit = state.transaction?.type === TransactionType.deposit;
  }
);

// EVENT HANDLERS
async function doToggleDeposit() {
  state.transactionTypeDeposit = !state.transactionTypeDeposit;
  await nextTick();
  state.transaction.amount = Math.abs(state.transaction.amount);
}

function doDeleteTransaction() {
  state.doingNetworkActivity = true;
  $messages.confirm({
    title: 'Delete transaction?',
    message: `Delete the transaction "${state.transaction?.name ?? 'this transaction'}"? This cannot be undone.`,
    okLabel: 'Delete transaction'
  }).then(async (confirmDelete) => {
    if (confirmDelete) {
      try {
        await accountsStore.deleteTransaction({
          accountId: state.transaction.accountId,
          transactionId: state.transaction.id
        });
        accountsStore.getAccounts(true).catch(() => { /* best-effort refresh */ });
        $router.go(-1);
        state.doingNetworkActivity = false;
      } catch (error) {
        $messages.apiError(error as AxiosError<unknown>);
        state.doingNetworkActivity = false;
      }
    } else {
      state.doingNetworkActivity = false;
    }
  });
}

function doKeyAction(keyEvent: KeyboardEvent) {
  const {
    shiftKey, ctrlKey, altKey, key
  } = keyEvent;

  if (ctrlKey && altKey) {
    switch (key) {
      case 'c':
        state.transaction.cleared = !state.transaction.cleared;
        break;
      case 'd':
        state.transactionTypeDeposit = !state.transactionTypeDeposit;
        break;
      // case 't':
      //   transactionName.value?.focus();
      //   break;
      // case 'a':
      //   transactionAmount.value?.focus();
      //   break;
      // case 'd':
      //   transactionDate.value?.focus();
      //   break;
      // case 'n':
      //   transactionNotes.value?.focus();
      // break;
      default:
        break;
    }
  } else if (key === 'escape') {
    $router.go(-1);
  } else if (key === 'enter' && shiftKey) {
    doSaveTransaction();
  }
}

async function doSaveTransaction() {
  if (state.doingNetworkActivity) {
    return;
  }
  state.doingNetworkActivity = true;
  const transaction: Transaction = { ...state.transaction };
  if (!transaction.name) {
    transaction.name = transaction.type;
  }
  transaction.name = transaction.name.trim();
  transaction.transactionDate = DateTime.fromISO(
    <string>transaction.transactionDate
  )
    .toUTC()
    .toFormat("yyyy-MM-dd'T'HH:mm:ss");
  transaction.amount = Number(
    String(transaction.amount).replace(/[^.\d]*/g, '')
  );

  // Validate notes:
  if (!transaction.notes?.note) {
    delete transaction.notes;
  }
  try {
    if (state.transaction.id) {
      await accountsStore.updateTransaction(transaction);
    } else {
      await accountsStore.createTransaction(transaction);
    }
    accountsStore.getAccounts(true).catch(() => { /* best-effort refresh */ });
    transactionsStore.fetchTransactionNames().catch(() => { /* best-effort refresh */ });
    $router.go(-1);
    state.doingNetworkActivity = false;
  } catch (error) {
    $messages.apiError(<AxiosError<unknown>>error);
    state.doingNetworkActivity = false;
  }
}

// OTHER FUNCTIONS

async function getTransaction() {
  try {
    if ($route.params.transactionId) {
      state.doingNetworkActivity = true;

      // Try local DB first so the form works offline
      let txData: Transaction | null = null;
      const localTx = await db.transactions.get($route.params.transactionId as string);
      if (syncStore.isOnline) {
        try {
          const response = await api.get(
            `/transactions/${$route.params.transactionId}?with=notes`
          );
          txData = response.data;
        } catch (e) {
          // If the API call fails but we have local data, use it
          if (localTx) {
            txData = localTx;
          } else {
            throw e;
          }
        }
      } else if (localTx) {
        // Offline: use local data
        txData = localTx;
      } else {
        throw new Error('Transaction not available offline');
      }

      state.doingNetworkActivity = false;
      state.transaction = txData;
      state.transaction.transactionDate = DateTime.fromSQL(
        <string>state.transaction.transactionDate,
        { zone: 'UTC' }
      )
        .toLocal()
        .toFormat("yyyy-MM-dd'T'HH:mm:ss");
      state.transaction.accountId = <string>$route.params.accountId;
      if (Screen.lt.md) {
        toolbarStore.addToolbarActionButton({
          button: {
            name: 'Save',
            icon: 'done',
            dataButtonType: 'toolbar-save-button',
            clickHandler: doSaveTransaction
          },
          end: true
        });
      }
    } else {
      state.transaction = {
        id: '',
        accountId: <string>$route.params.accountId,
        name: null,
        type: TransactionType.withdrawal,
        transactionDate: DateTime.now().toFormat("yyyy-MM-dd'T'HH:mm:ss"),
        amount: 0.0,
        notes: null,
        cleared: false
      };
      if (Screen.lt.md) {
        toolbarStore.addToolbarActionButton({
          button: {
            name: 'Save',
            icon: 'add',
            dataButtonType: 'toolbar-save-button',
            clickHandler: doSaveTransaction
          },
          end: true
        });
      }
    }
    if (!state.transaction.notes) {
      state.transaction.notes = {
        id: '',
        transactionId: state.transaction.id,
        note: ''
      };
    }
  } catch (error) {
    console.error(error);
    state.doingNetworkActivity = false;
    $messages.apiError(<AxiosError<unknown>>error);
  }
}

// INITIALIZATION / LIFECYCLE HOOKS
onMounted(() => {
  getTransaction();
});

onBeforeUnmount(() => {
  if (Screen.lt.md) toolbarStore.removeToolbarActionButton('Save');
});
</script>

<template>
  <div class="page transactions">
    <form @submit.prevent="doSaveTransaction">
      <div v-if="state.transaction" class="list">
        <div v-if="accountsStore.accounts.length > 1" class="item">
          <div class="item__section">
            <input-select
              ref="transactionAccount"
              v-model="state.transaction.accountId"
              type="text"
              class="form-item"
              :input-id="`input-account`"
              :options="accountsStore.accounts"
              :option-label="'name'"
              :option-value="'id'"
              :placeholder="'Account'"
            />
          </div>
        </div>
        <div class="item">
          <div class="item__section">
            <input-transaction-name
              v-model="state.transaction.name"
              :autofocus="shouldAutofocus"
            />
          </div>
        </div>
        <div class="item">
          <div class="item__section">
            <input-currency
              ref="transactionAmount"
              v-model="state.transaction.amount"
              type="text"
              pattern="[a-z]*"
              inputmode="decimal"
              step="0.01"
              input-id="input-amount"
              placeholder="Amount"
              @negative-pressed="doToggleDeposit"
            />
          </div>
        </div>
        <div class="item">
          <div class="item__section">
            <input-date
              v-model="state.transaction.transactionDate"
              class="form-item"
              :input-id="`input-date`"
              placeholder="Date of transaction"
            />
          </div>
        </div>
        <div v-if="Screen.gt.sm" class="columns">
          <input-transaction-type
            v-if="state.transaction"
            v-model="state.transactionTypeDeposit"
            :account-type="account.accountType"
          />
          <div class="item half">
            <div class="item__section">
              <div class="item__label"> Cleared? </div>
            </div>
            <div class="item__section item__section--side">
              <ToggleSwitch
                v-if="state.transaction"
                v-model="state.transaction.cleared"
                :disabled="isClearDisabled"
                aria-label="Cleared?"
              />
            </div>
          </div>
        </div>
        <template v-else>
          <input-transaction-type
            v-if="state.transaction"
            v-model="state.transactionTypeDeposit"
            :account-type="account.accountType"
          />
          <div v-if="state.transaction && !isClearDisabled" class="item">
            <div class="item__section">
              <div class="caption">Cleared</div>
              <ButtonGroup class="button-group button-group--spread">
                <AppButton
                  dense
                  rounded
                  :color="!state.transaction.cleared ? 'warning' : 'info'"
                  label="Pending"
                  :aria-pressed="!state.transaction.cleared"
                  @click="
                    state.transaction.cleared = false
                  "
                />
                <AppButton
                  dense
                  rounded
                  :color="state.transaction.cleared ? 'primary' : 'info'"
                  label="Cleared"
                  :aria-pressed="state.transaction.cleared"
                  @click="
                    state.transaction.cleared = true
                  "
                />
              </ButtonGroup>
            </div>
          </div>
        </template>

        <div class="item">
          <div class="item__section">
            <input-text
              v-if="state.transaction && state.transaction.notes"
              ref="transactionNotes"
              v-model="state.transaction.notes.note"
              filled
              :input-id="`input-notes`"
              placeholder="Notes"
              type="textarea"
            />
          </div>
        </div>
      </div>
      <div v-else class="list">
        <div v-for="(height, idx) in ['6vh', '6vh', '6vh', '6vh', '6vh', '12vh']" :key="idx" class="item">
          <div class="item__section">
            <Skeleton :height="height" />
          </div>
        </div>
      </div>
    </form>
    <div v-if="state.transaction" class="actions">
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
          :icon="existingTransaction ? 'done' : 'add'"
          :label="existingTransaction ? 'Save' : 'Add'"
          type="submit"
          @click="doSaveTransaction"
        />
      </ButtonGroup>
    </div>
    <AppButton
      v-if="existingTransaction"
      flat
      color="negative"
      class="full-width delete-button"
      icon="delete"
      label="Delete Transaction"
      @click="doDeleteTransaction"
    />
  </div>
</template>

<style>
.transactions {
  .form-item {
    width: 100%;
  }

  .danger {
    margin-top: 1rem;
  }
}
</style>
