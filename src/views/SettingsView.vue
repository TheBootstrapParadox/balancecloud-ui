<script setup lang="ts">
import {
  computed, reactive, ref, inject, onMounted, onBeforeUnmount
} from 'vue';
import type { PendingOperation } from 'src/services/localDb';
import { useRouter } from 'vue-router';
import ButtonGroup from 'primevue/buttongroup';
import ToggleSwitch from 'primevue/toggleswitch';
import { Screen } from 'src/ui/screen';
import AppButton from 'src/components/ui/AppButton.vue';

import api from 'src/api';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useSyncStore } from 'src/stores/syncStore';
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
};

type ViewState = {
  isReadyForThanks: boolean;
  settings: Setting[];
  user: User;
  doingLoad: boolean;
  appVersionNumber: string;
  appVersionCode: string;
};

// INJECTIONS
const $router = useRouter();
const settingsStore = useSettingsStore();
const userStore = useUserStore();
const accountsStore = useAccountsStore();
const toolbarStore = useToolbarStore();
const $messages = inject<Messages>('messages');

// PROPS / EMITS

// VM VARIABLES
const state = reactive<ViewState>({
  isReadyForThanks: false,
  settings: [],
  // The user may not have loaded yet; the form then shows empty user fields.
  user: JSON.parse(JSON.stringify(userStore.currentUser ?? {})),
  doingLoad: false,
  appVersionNumber: null,
  appVersionCode: null
});

// Save stays off until the stored settings have loaded, so a failed load
// cannot write the form's defaults back.
const isLoaded = ref(false);
const loadFailed = ref(false);

const syncStore = useSyncStore();
syncStore.updatePendingOpsCount();

const stuckLabel = computed(() => {
  const n = syncStore.stuckOpsCount;
  return n === 1
    ? '1 change could not be saved. The server refused it, so it is kept. Retry it, or delete it.'
    : `${n} changes could not be saved. The server refused them, so they are kept. Retry them, or delete one.`;
});

const verbs: Record<string, string> = { POST: 'Add', PUT: 'Change', DELETE: 'Delete' };

function describeChange(op: PendingOperation) {
  let what = op.url;
  if (op.url.startsWith('/transactions')) what = 'a transaction';
  else if (op.url.startsWith('/settings/')) what = `the setting ${op.url.split('/')[2]}`;
  else if (op.url === '/me') what = 'your profile';
  return `${verbs[op.method]} ${what}: refused by the server (${op.refused?.status ?? '?'})`;
}

async function retryStuckChanges() {
  await syncStore.retryStuckOps();
}

async function deleteStuckChange(op: PendingOperation) {
  const confirmed = await $messages.confirm({
    message: 'Delete this change? It was refused and has not reached the server.'
  });
  if (confirmed) await syncStore.deleteStuckOp(op.id);
}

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
  if (!isLoaded.value) return;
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
      .confirm({
        title: 'Delete your account?',
        message: `
        Time to part ways? That's fine. Not everyone loves BalanceCloud.
        Deleting your account will remove all data,
        and you will no longer be able to sync your balance across devices.
        Deleting your account cannot be undone.
        Are you sure you want to?
      `,
        okLabel: 'Delete my account'
      })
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
  state.appVersionNumber = import.meta.env.VITE_VERSION;
  state.appVersionCode = 'PWA-Web';
}

async function fetchSettings() {
  try {
    await settingsStore.fetchSettings(true);
    // The form copies the settings when it is built, so rebuild it with the loaded values.
    buildSettingsView();
    isLoaded.value = true;
    loadFailed.value = false;
  } catch (error) {
    console.error(error);
    isLoaded.value = false;
    loadFailed.value = true;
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
      title: 'Theme (Requires restart)',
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
      component: 'AppButton',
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
      component: 'AppButton',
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
      clickHandler: doSaveSettings,
      get disabled() {
        return !isLoaded.value;
      }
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
  <div class="page settings">
    <div v-if="Screen.gt.sm" class="actions">
      <ButtonGroup class="button-group button-group--spread">
        <AppButton
          flat
          color="info"
          icon="close"
          label="Cancel"
          @click="$router.back()"
        />
        <AppButton
          flat
          color="primary"
          icon="check"
          label="Save"
          :disabled="!isLoaded"
          @click="doSaveSettings"
        />
      </ButtonGroup>
    </div>
    <div v-if="loadFailed" class="empty" role="alert">
      <p>Settings could not be loaded, so Save is off. Check your connection and try again.</p>
      <AppButton flat color="primary" icon="refresh" label="Try again" @click="fetchSettings" />
    </div>
    <div v-if="syncStore.stuckOpsCount > 0" class="empty" role="alert" data-cy="stuck-changes">
      <p>{{ stuckLabel }}</p>
      <ul class="stuck__list">
        <li v-for="op in syncStore.stuckOps" :key="op.id" class="stuck__item">
          <span>{{ describeChange(op) }}</span>
          <AppButton flat dense color="negative" icon="delete" label="Delete" @click="deleteStuckChange(op)" />
        </li>
      </ul>
      <AppButton flat color="primary" icon="refresh" label="Retry" @click="retryStuckChanges" />
    </div>
    <div class="list">
      <div v-for="(setting, idx) in state.settings" :key="idx" class="item">
        <template v-if="setting.component == 'InputSwitch'">
          <div class="item__section">
            <div class="item__label">
              {{ setting.title }}
            </div>
          </div>
          <div class="item__section item__section--side">
            <ToggleSwitch v-model="(setting.value as boolean)" :disabled="setting.disabled" :aria-label="setting.title" />
          </div>
        </template>
        <template v-else>
          <div class="item__section">
            <component
              :is="setting.component === 'AppButton' ? AppButton : setting.component"
              v-bind="setting"
              v-model="setting.value"
              :placeholder="setting.title"
              v-on="setting?.events ?? {}"
              @input="doUpdateSetting(setting, $event)"
            />
          </div>
        </template>
      </div>
      <div v-if="state.appVersionNumber" class="item app-version">
        <div class="item__section">
          <div class="item__label"> App Version </div>
        </div>
        <div class="item__section">
          <div class="item__label text-right">
            {{ state.appVersionNumber }}
            <template v-if="state.appVersionCode">
              ({{ state.appVersionCode }})
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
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
