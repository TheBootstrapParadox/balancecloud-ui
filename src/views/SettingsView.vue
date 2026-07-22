<script setup lang="ts">
import {
  reactive, inject, onMounted, onBeforeUnmount
} from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import type { QBtnProps } from 'quasar';

import api from 'src/api';
import useStylePage from 'src/composables/useStylePage';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useUserStore } from 'src/stores/userStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useToolbarStore } from 'src/stores/toolbarStore';

import type { Account, User } from 'src/types/models';
import { Messages } from 'src/utils/messages';

// TYPE DEFINITIONS
type FutureOption = {
  label: string;
  value: boolean;
};
type SettingOptions =
  | string
  | {
      label: string;
      value: string | boolean;
    };
type Setting = {
  title?: string;
  label?: string;
  labelFor?: string;
  labelWidth?: string;
  component: string;
  type?: string;
  saveDispatch: string;
  key?: string;
  value?: string | boolean | number | object;
  disabled?: boolean;
  options?: SettingOptions[];
  optionLabel?: string;
  optionValue?: string;
  class?: string | string[];
  toggleIndeterminate?: boolean;
  [key: string]: unknown;
  events?: {
    [key: string]: () => void;
  };
} & QBtnProps;

type ViewState = {
  isReadyForThanks: boolean;
  settings: Setting[];
  user: User;
  doingLoad: boolean;
  appVersionNumber: string;
  appVersionCode: string;
};

// INJECTIONS
const $q = useQuasar();
const $router = useRouter();
const settingsStore = useSettingsStore();
const userStore = useUserStore();
const accountsStore = useAccountsStore();
const toolbarStore = useToolbarStore();
const { stylePage, pageHeight } = useStylePage();
const $messages = inject<Messages>('messages');

// PROPS / EMITS

// VM VARIABLES
const state = reactive<ViewState>({
  isReadyForThanks: false,
  settings: [],
  user: JSON.parse(JSON.stringify(userStore.currentUser)),
  doingLoad: false,
  appVersionNumber: null,
  appVersionCode: null
});

const currencySymbolList = ['$', '£', 'ƒ', 'R$', '¥', '₱', '€'];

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
const accountsList = ((): SettingOptions[] => [
  {
    label: 'none',
    value: null
  },
  ...accountsStore.accounts.map((account: Account) => ({
    label: account.name,
    value: account.id
  }))
])();

function doUpdateSetting(setting: Setting, value: string) {
  // eslint-disable-next-line no-param-reassign
  setting.value = value;
}

function doChangePassword() {
  $messages.prompt('What is your new password?').then((password: string) => {
    if (password) {
      api
        .put(`password/${userStore.currentUser.id}`, {
          password
        })
        .then(({ data }) => {
          $messages.show(data?.message, 'primary');
        })
        .catch((error) => {
          if (error.status) $messages.apiError(error);
          else $messages.error(`${error.name}: ${error.message}`);
        });
    }
  });
}

async function doSaveSettings() {
  // For dark mode
  const storeDarkTheme = settingsStore.settings.darkTheme;
  state.doingLoad = true;
  const savePromises = state.settings
    .filter((setting) => setting.saveDispatch)
    .map((setting) => {
      if (setting.saveDispatch === 'saveSetting') {
        return settingsStore.saveSetting(setting.key, setting.value);
      }
      return userStore.saveUserValue({ key: setting.key, value: setting.value });
    });
  const results = await Promise.allSettled(savePromises);
  state.doingLoad = false;
  const failures = results.filter((r) => r.status === 'rejected');
  if (failures.length > 0) {
    $messages.show('Some settings could not be saved. They will sync when you\'re back online.', 'warning');
  } else {
    $messages.show('Settings saved.', 'primary');
  }
  if (storeDarkTheme !== state.settings.find((s) => s.key === 'darkTheme').value) {
    $messages.show('Theme change requires a restart.', 'accent');
    setTimeout(() => {
      $router.replace('/');
      setTimeout(() => {
        window.location.reload();
      }, 2400);
    }, 0);
  }
}

function doAskToDeleteAccount() {
  setTimeout(() => {
    $messages
      .confirm(
        `
        Time to part ways? That's fine. Not everyone loves BalanceCloud.
        Deleting your account will remove all data,
        and you will no longer be able to sync your balance across devices.
        Deleting your account cannot be undone.
        Are you sure you want to?
      `
      )
      .then(doConfirmDelete);
  }, 250);
}

async function doConfirmDelete(shouldDelete: boolean) {
  const { email } = userStore.currentUser;

  if (!shouldDelete) return;
  api
    .deleteMe()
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
    message
      += ' You will receive email confirmation once your account has been removed.';
  }
  message += ' Do you want to pop over to the Contact Page and tell us why?';
  $messages.confirm(message).then((result) => {
    if (result) $router.push('/app/contact');
    else $router.replace('/');
  });
}

// OTHER FUNCTIONS
async function getAppVersions() {
  state.appVersionNumber = process.env.VERSION;
  state.appVersionCode = 'PWA-Web';
}

async function fetchSettings() {
  try {
    await settingsStore.fetchSettings(true);
    state.settings.filter(({ saveDispatch }) => saveDispatch === 'saveSetting');
  } catch (error) {
    console.error(error);
  }
}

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
      value: settingsStore.setting('currency') as string,
      options: currencySymbolList
    },
    {
      title: 'Default Account',
      labelFor: 'default-account',
      labelWidth: '100%',
      component: 'InputSelect',
      saveDispatch: 'saveSetting',
      key: 'defaultAccount',
      value: (settingsStore.settings.defaultAccount as string) || null,
      options: accountsList,
      optionLabel: 'label',
      optionValue: 'value'
    },
    {
      label: 'Theme (Requires restart)',
      labelFor: 'theme',
      component: 'InputButtonGroup',
      saveDispatch: 'saveSetting',
      key: 'darkTheme',
      value: (settingsStore.settings.darkTheme as string) || 'System',
      options: [
        {
          label: 'System',
          value: 'System'
        },
        {
          label: 'Dark',
          value: 'Dark'
        },
        {
          label: 'Light',
          value: 'Light'
        }
      ],
      unelevated: true,
      ripple: true,
      inactiveColor: 'info'
    },
    {
      title: 'Show Future Balances',
      labelFor: 'show-future-balance',
      component: 'InputSwitch',
      saveDispatch: 'saveSetting',
      key: 'showFuture',
      value: (settingsStore.settings.showFuture as boolean) || false,
      options: futureList
    },
    {
      label: 'Change Password',
      labelFor: 'change-password',
      component: 'QBtn',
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
      label: 'Delete my account',
      labelFor: 'delete-account',
      component: 'QBtn',
      color: 'negative',
      icon: 'delete',

      ripple: true,
      unelevated: true,
      saveDispatch: null,
      disabled: false,
      events: {
        click: doAskToDeleteAccount
      }
    }
  ];
};
onMounted(() => {
  fetchSettings();
  getAppVersions();

  toolbarStore.addToolbarActionButton({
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
  toolbarStore.removeToolbarActionButton('Save');
});

buildSettingsView();
</script>

<template>
  <q-page class="settings" :style-fn="stylePage">
    <q-scroll-area :style="`height:${pageHeight}px;`">
      <div v-if="$q.screen.gt.sm" class="row q-mt-md">
        <div class="col text-right">
          <q-btn-group spread flat>
            <q-btn
              flat
              color="info"
              icon="close"
              label="Cancel"
              @click="$router.back()"
            />
            <q-btn
              flat
              color="primary"
              icon="check"
              label="Save"
              @click="doSaveSettings"
            />
          </q-btn-group>
        </div>
      </div>
      <q-list>
        <q-item v-for="(setting, idx) in state.settings" :key="idx">
          <template v-if="setting.component == 'InputSwitch'">
            <q-item-section>
              <q-item-label>
                {{ setting.title }}
              </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle v-model="setting.value" :disable="setting.disabled" />
            </q-item-section>
          </template>
          <template v-else>
            <q-item-section>
              <component
                :is="setting.component"
                v-bind="setting"
                v-model="setting.value"
                :placeholder="setting.title"
                v-on="setting?.events ?? {}"
                @input="doUpdateSetting(setting, $event)"
              />
            </q-item-section>
          </template>
        </q-item>
        <q-item v-if="state.appVersionNumber" class="q-mt-md">
          <q-item-section>
            <q-item-label> App Version </q-item-label>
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
