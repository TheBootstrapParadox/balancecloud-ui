<script setup lang="ts">
import {
  ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, inject
} from 'vue';

import api from 'src/api';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import type { AxiosError } from 'axios';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';

import type { Account, AccountType } from 'src/types/models';
import { Messages } from 'src/utils/messages';

interface IAccountDetailsState {
  account: Account;
  accountTypes: AccountType[];
}

const $router = useRouter();
const $route = $router.currentRoute.value;
const accountsStore = useAccountsStore();
const toolbarStore = useToolbarStore();
const $q = useQuasar();
const $messages = inject<Messages>('messages');
const isReady = ref(false);
const state = reactive<IAccountDetailsState>({
  account: null,
  accountTypes: []
});

const autocapitalizeSetting = computed(() => ($q.platform.is.android ? 'words' : 'on'));
const existingAccount = computed(() => (Boolean(state.account?.id)));

const getAccountDetails = async () => {
  if ($route.params.accountId) {
    const response = await api.get(`/accounts/${$route.params.accountId}`);
    state.account = response.data;
  } else {
    state.account = {
      id: null,
      name: null,
      accountTypeId: 1
    };
  }
};

const getAccountTypes = async () => {
  state.accountTypes = (await api.get('/accounttypes')).data;
};

const doDeleteAccount = async () => {
  const confirmDelete: boolean = await $messages.confirm('This cannot be undone.');

  if (!confirmDelete) {
    return;
  }
  try {
    await api.delete(`/accounts/${state.account.id}`);

    nextTick(() => {
      accountsStore.getAccounts(true);
      $router.go(-1);
    });
  } catch (error) {
    $messages.apiError(error as AxiosError);
  }
};

const doSaveAccount = async ($evt: Event | undefined) => {
  if ($evt && 'preventDefault' in $evt) {
    $evt.preventDefault();
  }
  let response;
  const account = { ...state.account };

  try {
    if (account.id) {
      response = await api.put(`/accounts/${account.id}`, account);
    } else {
      response = await api.post('/accounts', account);
    }
    if (response.status >= 200 && response.status < 299) {
      await accountsStore.getAccounts(true);
      $router.go(-1);
    }
  } catch (e) {
    console.error(e);
    $messages.apiError(<AxiosError>e);
  }
};

onMounted(async () => {
  toolbarStore.addToolbarActionButton({
    button: {
      name: 'Add',
      icon: 'done',
      dataButtonType: 'toolbar-save-button',
      clickHandler: doSaveAccount
    },
    end: true
  });

  await getAccountDetails();
  getAccountTypes();
  isReady.value = true;
});

onBeforeUnmount(() => {
  toolbarStore.removeToolbarActionButton('Add');
});
</script>

<template>
  <q-page class="account" padding>
    <q-form
      v-if="isReady"
      data-testid="account-form"
      class="q-gutter-md"
      @submit.prevent="doSaveAccount"
    >
      <input-text
        v-model="state.account.name"
        data-testid="account-name"
        type="text"
        :autocapitalize="autocapitalizeSetting"
        spellcheck="true"
        placeholder="Account name"
      />

      <input-select
        v-model="state.account.accountTypeId"
        data-testid="account-type"
        placeholder="Account Type"
        :options="state.accountTypes"
        option-value="id"
        option-label="name"
      />

      <input-currency
        v-model="state.account.startingBalance"
        data-testid="starting-balance"
        placeholder="Starting Balance"
      />

      <template v-if="$q.screen.gt.sm">
      <div class="row">
        <div class="col-4"></div>
        <div class="col-8 text-right">
          <q-btn-group
            unelevated
            class="q-mb-lg q-mx-md"
          >
            <q-btn
              flat
              color="info"
              icon="close"
              label="cancel"
              @click="$router.go(-1)"
            />
            <q-btn
              flat
              color="primary"
              :icon="`${!existingAccount ? 'add' : 'done'}`"
              :label="`${(!existingAccount) ? 'Add' : 'Save'}`"
              @click="doSaveAccount"
            />
          </q-btn-group>
        </div>
      </div>
    </template>
    <q-btn
      v-if="existingAccount"
      flat
      color="negative"
      class="full-width q-mt-lg"
      icon="delete"
      label="Delete Account"
      @click="doDeleteAccount"
    />
    </q-form>
  </q-page>
</template>

<style lang="scss">
  .account {
    .loader {
      margin:auto;
      min-height:100%;
      text-align:center;
    }

    .form-item {
      width: 100%;
    }
  }
</style>
