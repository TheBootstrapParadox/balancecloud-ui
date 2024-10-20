<script setup lang="ts">
import {
  reactive, inject, computed, onMounted, onBeforeUnmount
} from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import type { QBtnProps } from 'quasar';

import api from 'src/api';
import useStylePage from 'src/composables/useStylePage';

import type { Account, User } from 'src/types/models';
import { Messages } from 'src/utils/messages';

// TYPE DEFINITIONS
type FutureOption = {
  label: string,
  value: boolean
}
type SettingOptions = string | {
  label: string,
  value: string | boolean
}
type Setting = {
  title?: string,
  label?: string,
  labelFor?: string,
  labelWidth?: string,
  component: string,
  type?: string,
  saveDispatch: string,
  key?: string,
  value?: string|boolean|number|object,
  disabled?: boolean,
  options?: SettingOptions[]
  optionLabel?: string,
  optionValue?: string,
  events?: {
    [key: string]: () => void
  }
} & QBtnProps;
type ViewState = {
  isReadyForThanks: boolean,
  settings: Setting[],
  user: User,
  doingLoad: boolean,
  appVersionNumber: string
  appVersionCode: string
}

// INJECTIONS
const $store = useStore();
const $router = useRouter();
const $q = useQuasar();
const { stylePage, pageHeight } = useStylePage();
const $messages = inject<Messages>('messages');

// PROPS / EMITS

// VM VARIABLES
const state = reactive<ViewState>({
  isReadyForThanks: false,
  settings: [],
  user: JSON.parse(JSON.stringify($store.getters.currentUser)),
  doingLoad: false,
  appVersionNumber: null,
  appVersionCode: null
});

const isDev = computed(() => process.env.NODE_ENV === 'development');
const isCordova = computed(() => $q.platform.is.cordova);
const currencySymbolList = [
  '$',
  '£',
  'ƒ',
  'R$',
  '¥',
  '₱',
  '€'
];

const futureList: FutureOption[] = [
  {
    label: 'Yes',
    value: true
  },
  {
    label: 'No',
    value: false
  }
];
const accountsList = ((): SettingOptions[] => {
  // eslint-disable-next-line no-unused-expressions
  $store.getters.accounts;
  return [
    {
      label: 'none',
      value: null
    },
    ...$store.getters.accounts.map((account: Account) => ({
      label: account.name,
      value: account.id
    }))
  ];
})();

function doUpdateSetting(setting: Setting, value: string) {
  // eslint-disable-next-line no-param-reassign
  setting.value = value;
}

function doChangePassword() {
  $messages.prompt('What is your new password?')
    .then((password: string) => {
      if (password) {
        api.put(`password/${$store.getters.currentUser.id}`, {
          password
        }).then(({ data }) => {
          $messages.show(data?.message, 'primary');
        }).catch((error) => {
          if (error.status) $messages.apiError(error);
          else $messages.error(`${error.name}: ${error.message}`);
        });
      }
    });
}

async function doSaveSettings() {
  state.doingLoad = true;
  state.settings.forEach(async (setting) => {
    if (setting.saveDispatch) {
      await $store.dispatch(setting.saveDispatch, {
        key: setting.key,
        value: setting.value
      });
    }
  });
  state.doingLoad = false;
  $messages.show('Settings saved.', 'primary');
}

function doAskToDeleteAccount() {
  $messages
    .confirm(`
      Time to part ways? That's fine. Not everyone loves BalanceCloud.
      Deleting your account will remove all data,
      and you will no longer be able to sync your balance across devices.
      Deleting your account cannot be undone.
      Are you sure you want to?
    `).then(doConfirmDelete);
}

async function doConfirmDelete(shouldDelete: boolean) {
  const {
    email
  } = $store.getters.currentUser;

  if (!shouldDelete) return;
  api.deleteMe()
    .then(() => {
      doShowDeleteConfirmationMessage(!!email);
    })
    .catch((e) => {
      console.error(e);
      $messages.apiError(e);
    });
}

function doShowDeleteConfirmationMessage(showEmailSentence: boolean) {
  let message = 'Your account deletion has been sent and should be complete within 24 hours.';
  if (showEmailSentence) {
    message += ' You will receive email confirmation once your account has been removed.';
  }
  message += ' Do you want to pop over to the Contact Page and tell us why?';
  $messages.confirm(message)
    .then((result) => {
      if (result) $router.push('/app/contact');
      else $router.replace('/');
    });
}

// OTHER FUNCTIONS
async function getAppVersions() {
  if (isCordova.value) {
    state.appVersionNumber = await cordova.getAppVersion.getVersionNumber();
    state.appVersionCode = await cordova.getAppVersion.getVersionCode();
  } else {
    state.appVersionNumber = process.env.VERSION;
    state.appVersionCode = 'PWA-Web';
  }
}

async function fetchSettings() {
  try {
    await $store.dispatch('fetchSettings', true);
    state.settings.filter(({ saveDispatch }) => saveDispatch === 'saveSetting');
  } catch (error) {
    console.error(error);
  }
}

// async function getMeta() {
//   if (!isCordova.value) {
//     return { web: true };
//   }
//   const versionNumber = await cordova.getAppVersion.getVersionNumber();
//   const versionCode = await cordova.getAppVersion.getVersionCode();
//   const packageName = await cordova.getAppVersion.getPackageName();
//   const app = { packageName, version: { versionNumber, versionCode } };
//   return { app /* , device */ };
// }

// INITIALIZATION / LIFECYCLE HOOKS
const buildSettingsView = () => {
  state.settings = [
    {
      title: 'Username (not editable)',
      labelFor: 'input-username',
      labelWidth: '100%',
      component: 'InputText',
      type: 'text',
      saveDispatch: 'saveUserValue',
      key: 'username',
      value: state.user.username,
      disabled: true
    },
    {
      title: 'Name',
      labelFor: 'input-name',
      labelWidth: '100%',
      component: 'InputText',
      type: 'text',
      saveDispatch: 'saveUserValue',
      key: 'name',
      value: state.user.name,
      disabled: false
    },
    {
      title: 'Email',
      labelFor: 'input-email',
      labelWidth: '100%',
      component: 'InputText',
      type: 'email',
      saveDispatch: 'saveUserValue',
      key: 'email',
      value: state.user.email,
      disabled: false
    },
    {
      title: 'Currency',
      labelFor: 'input-currency',
      labelWidth: '90%',
      component: 'InputSelect',
      saveDispatch: 'saveSetting',
      key: 'currency',
      value: $store.getters.setting('currency'),
      options: currencySymbolList
    },
    {
      title: 'Default Account',
      labelFor: 'default-account',
      labelWidth: '100%',
      component: 'InputSelect',
      saveDispatch: 'saveSetting',
      key: 'defaultAccount',
      value: $store.getters.settings.defaultAccount || null,
      options: accountsList,
      optionLabel: 'label',
      optionValue: 'value'
    },
    {
      component: 'QBtn',
      label: 'Change Password',
      color: 'primary',
      flat: true,
      type: 'button',
      saveDispatch: null,
      disabled: false,
      events: {
        click: doChangePassword
      }
    },
    {
      title: 'Show Future Balance',
      labelFor: 'show-future-balance',
      component: 'InputSwitch',
      saveDispatch: 'saveSetting',
      key: 'showFuture',
      value: $store.getters.settings.showFuture || false,
      options: futureList
    }
  ];
};
onMounted(() => {
  fetchSettings();
  getAppVersions();

  $store.dispatch('addToolbarActionButton', {
    button: {
      name: 'Save',
      icon: 'done',
      dataButtonType: 'toolbar-save-button',
      clickHandler: doSaveSettings
    },
    end: true
  });
});
onBeforeUnmount(() => {
  $store.dispatch('removeToolbarActionButton', 'Save');
});

buildSettingsView();

</script>

<template>
  <q-page class="settings" :style-fn="stylePage">
    <q-scroll-area :style="`height:${pageHeight}px;`">
      <q-list>
        <q-item
          v-for="(setting,idx) in state.settings"
          :key="idx"
        >
          <template v-if="setting.component == 'InputSwitch'">
            <q-item-section>
              <q-item-label>
                {{ setting.title }}
              </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle
                v-model="setting.value"
                :disable="setting.disabled"
                />
            </q-item-section>
          </template>
          <template v-else>
            <q-item-section>
              <component
                :is="setting.component"
                v-bind="setting"
                v-model="setting.value"
                :placeholder="setting.title"
                v-on="setting?.events ?? ({})"
                @input="doUpdateSetting(setting, $event)"
              />
            </q-item-section>
          </template>
        </q-item>
        <q-item v-if="state.appVersionNumber">
          <q-item-section>
            <q-item-label>
              App Version
            </q-item-label>
          </q-item-section>
          <q-item-section>
            <q-item-label class="text-right">
              {{ state.appVersionNumber }}
              <template v-if="state.appVersionCode">
                ({{ state.appVersionCode }})
              </template>
            </q-item-label>
          </q-item-section>
        </q-item>

        <q-item>
          <q-btn
            v-if="isDev || isCordova"
            class="form-control"
            color="red"
            icon="delete"
            label="Delete my account"
            style="width: 100%;"
            @click="doAskToDeleteAccount"
          />
        </q-item>

      </q-list>
    </q-scroll-area>
  </q-page>
</template>

<style lang="scss">
  .settings {
    .small-label {
      font-size: 0.875rem;
    }

    .form-item {
      width: 100%;

      &.text-right {
        .select-input {
          text-align: right;
        }
      }
    }
  }
</style>
