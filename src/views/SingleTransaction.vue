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
import { useQuasar } from 'quasar';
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
const $q = useQuasar();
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
  () => isClearDisabled,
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
  $messages.confirm('This cannot be undone.').then(async (confirmDelete) => {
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
      if ($q.screen.lt.md) {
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
      if ($q.screen.lt.md) {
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
  if ($q.screen.lt.md) toolbarStore.removeToolbarActionButton('Save');
});
</script>

<template>
  <q-page class="transactions">
    <q-form @submit="doSaveTransaction">
      <q-list v-if="state.transaction">
        <q-item v-if="accountsStore.accounts.length > 1">
          <q-item-section>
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
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <input-transaction-name
              v-model="state.transaction.name"
              :autofocus="shouldAutofocus"
            />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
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
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <input-date
              v-model="state.transaction.transactionDate"
              class="form-item"
              :input-id="`input-date`"
              placeholder="Date of transaction"
            />
          </q-item-section>
        </q-item>
        <div v-if="$q.screen.gt.sm" class="row">
          <q-item class="col-xs-6">
            <q-item-section>
              <q-item-label>
                {{ account.accountType.depositName }}?
              </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle
                v-if="state.transaction"
                v-model="state.transactionTypeDeposit"
              />
            </q-item-section>
          </q-item>
          <q-item class="col-xs-6">
            <q-item-section>
              <q-item-label> Cleared? </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle
                v-if="state.transaction"
                v-model="state.transaction.cleared"
                :disable="isClearDisabled"
              />
            </q-item-section>
          </q-item>
        </div>
        <template v-else>
          <q-item v-if="state.transaction">
            <q-item-section>
              <q-item-label class="text-caption q-pb-xs">Type of transaction</q-item-label>
              <q-btn-group spread unelevated>
                <q-btn
                  dense
                  rounded
                  :color="state.transactionTypeDeposit ? 'primary' : 'info'"
                  :label="account.accountType.depositName"
                  @click="
                    state.transactionTypeDeposit = true
                  "
                />
                <q-btn
                  dense
                  rounded
                  :color="state.transactionTypeDeposit ? 'info' : 'accent'"
                  :label="account.accountType.withdrawalName"
                  @click="
                    state.transactionTypeDeposit = false
                  "
                />
              </q-btn-group>
            </q-item-section>
          </q-item>
          <q-item  v-if="state.transaction && !isClearDisabled">
            <q-item-section>
              <q-item-label class="text-caption q-pb-xs">Cleared</q-item-label>
              <q-btn-group spread unelevated>
                <q-btn
                  dense
                  rounded
                  :color="!state.transaction.cleared ? 'warning' : 'info'"
                  label="Pending"
                  @click="
                    state.transaction.cleared = false
                  "
                />
                <q-btn
                  dense
                  rounded
                  :color="state.transaction.cleared ? 'primary' : 'info'"
                  label="Cleared"
                  @click="
                    state.transaction.cleared = true
                  "
                />
              </q-btn-group>
            </q-item-section>
          </q-item>
        </template>

        <q-item>
          <q-item-section>
            <input-text
              v-if="state.transaction && state.transaction.notes"
              ref="transactionNotes"
              v-model="state.transaction.notes.note"
              filled
              clickable
              ripple
              :input-id="`input-notes`"
              placeholder="Notes"
              type="textarea"
            />
          </q-item-section>
        </q-item>
      </q-list>
      <q-list v-else>
        <q-item>
          <q-item-section>
            <q-skeleton square style="height: 6vh" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-skeleton square style="height: 6vh" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-skeleton square style="height: 6vh" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-skeleton square style="height: 6vh" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-skeleton square style="height: 6vh" />
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-skeleton square style="height: 12vh" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-form>
    <div v-if="state.transaction" class="row">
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
            :icon="existingTransaction ? 'done' : 'add'"
            :label="existingTransaction ? 'Save' : 'Add'"
            type="submit"
            @click="doSaveTransaction"
          />
        </q-btn-group>
      </div>
    </div>
    <q-btn
      v-if="existingTransaction"
      flat
      color="negative"
      class="full-width q-mt-lg"
      icon="delete"
      label="Delete Transaction"
      @click="doDeleteTransaction"
    />
  </q-page>
</template>

<style lang="scss">
.transactions {
  .form-item {
    width: 100%;
  }

  .danger {
    margin-top: 1rem;
  }
}
</style>
