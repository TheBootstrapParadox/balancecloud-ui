<script setup lang="ts">
import {
  ref, reactive, computed, inject
} from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/authStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import PInputText from 'primevue/inputtext';
import ProgressBar from 'primevue/progressbar';
import { Screen as screen } from 'src/ui/screen';
import AppButton from 'src/components/ui/AppButton.vue';
import type { Messages } from 'src/utils/messages';
import InputPassword from 'src/components/InputPassword.vue';

const $router = useRouter();
const authStore = useAuthStore();
const accountsStore = useAccountsStore();
const settingsStore = useSettingsStore();
const $messages = inject<Messages>('messages');

const isReady = ref(false);
const isSigningIn = ref(false);
const isShowingPassword = ref(false);
const form = reactive<{ username: string; password: string }>({
  username: '',
  password: ''
});
const iconStyle = computed((): { padding: string; width: string } => {
  if (screen.height < 500) return { padding: '0rem', width: '5%' };
  if (screen.height < 800) return { padding: '0rem', width: '30%' };
  if (screen.height < 1000) return { padding: '1rem', width: '256px' };
  return { padding: '1rem', width: '30%' };
});
const initialize = () => {
  if (authStore.isAuthenticated) {
    $router.replace('/app/accounts');
    return;
  }
  if (authStore.refreshToken) {
    console.debug(authStore.refreshToken);
    authStore
      .refreshOauthToken()
      .then(() => authStore.getSelf())
      .then(() => $router.replace('/app/accounts'))
      .catch((error) => {
        console.error(error);
      });
  }

  isReady.value = true;
};

const doSendPasswordReset = async () => {
  $router.push('/forgotpassword');
};

const doRedirect = async () => {
  const settings = await settingsStore.fetchSettings(true);
  if (settings.defaultAccount && settings.defaultAccount !== '') {
    // go to default account
    await accountsStore.getAccounts();
    $router.replace(`/app/accounts/${settings.defaultAccount}`);
  } else {
    // go to home
    $router.replace('/app/accounts');
  }
};

const doLogin = async ($evt: Event) => {
  if ($evt) {
    try {
      $evt.preventDefault();
      $evt.stopPropagation();
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (e) {
      // Do nothing
    }
  }
  isSigningIn.value = true;
  try {
    await authStore.getOauthToken(form);
    doRedirect();
    isSigningIn.value = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    if (typeof error !== 'string') {
      switch (error.name) {
        case 'RangeError':
          $messages.warn(error.message);
          break;
        case 'Error':
          // Messages from the server, or the fallback from requestOauthToken.
          $messages.error(error.message);
          break;
        case 'TypeError':
        default:
          console.error(error);
          if (import.meta.env.MODE === 'development') {
            $messages.error(
              `An unexpected error has occurred. Please try again.
                  Error: ${error.message} (${error.name}) at ${error.fileName}:${error.lineNumber}`
            );
          } else {
            $messages.error(
              'An unexpected error has occurred. Please try again.'
            );
          }
      }
    } else {
      $messages.warn(error);
    }
    isSigningIn.value = false;
  }
};

initialize();
</script>

<template>
  <div class="screen">
    <div class="toolbar toolbar--spacer" />
    <Transition appear name="rise">
      <div class="page page--padded login">
        <div
          class="text-center"
          :style="`padding-top: ${iconStyle.padding}; padding-bottom: ${iconStyle.padding}`"
        >
          <img
            src="/bc.png"
            class="logo"
            :style="{ width: iconStyle.width }"
            alt="BalanceCloud"
          />
        </div>
        <div class="narrow narrow--form text-center">
          <section v-if="isReady">
            <form novalidate @submit="doLogin">
              <div class="field form-control">
                <div class="field__control">
                  <PInputText
                    v-model="form.username"
                    data-testid="username"
                    class="field__input"
                    type="text"
                    autocomplete="username"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    placeholder="Username"
                  />
                </div>
              </div>
              <input-password
                v-model="form.password"
                data-testid="password"
                autocomplete="current-password"
                autocorrect="off"
                autocapitalize="off"
                :type="isShowingPassword ? 'text' : 'password'"
                placeholder="Password"
                :password-visibility="isShowingPassword"
                @toggle-password="
                  isShowingPassword = !isShowingPassword
                "
              />
              <AppButton
                color="primary"
                class="form-control full-width"
                type="submit"
                :disabled="isSigningIn"
                @click="doLogin"
              >
                Sign in
              </AppButton>
              <AppButton
                outline
                color="primary"
                class="form-control full-width"
                @click="doSendPasswordReset"
              >
                Forgot password?
              </AppButton>
              <div class="small-print">
                Not signed up yet?
              </div>
              <AppButton
                flat
                color="primary"
                class="form-control"
                @click="$router.push('signup')"
              >
                Sign up now for free
              </AppButton>
            </form>
          </section>
          <section v-else data-testid="sign-in-loading">
            <ProgressBar mode="indeterminate" aria-label="Signing in" />
          </section>
        </div>
        <div v-if="screen.height > 500" class="balance-footer">
          Need help?<br />
          <router-link to="contact"> Tap here to contact us </router-link>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style>
.login {
  .form-control {
    margin-bottom: 0.5rem;

    .no-margin {
      margin: 0;
    }
  }

  &.page--material {
    .form-control {
      margin-bottom: 1rem;
    }
  }

  .balance-footer {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2rem;
  }
}
</style>
