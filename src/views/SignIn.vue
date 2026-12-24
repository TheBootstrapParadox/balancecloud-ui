<script setup lang="ts">
import {
  ref, reactive, computed, inject
} from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/authStore';
import { useAccountsStore } from 'src/stores/accountsStore';
import { useSettingsStore } from 'src/stores/settingsStore';
import { useQuasar } from 'quasar';
import type { Messages } from 'src/utils/messages';
import InputPassword from 'src/components/InputPassword.vue';

const $router = useRouter();
const authStore = useAuthStore();
const accountsStore = useAccountsStore();
const settingsStore = useSettingsStore();
const $messages = inject<Messages>('messages');
const { screen } = useQuasar();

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
const formColumns = computed((): { borderCol: string, formCol: string } => {
  if (screen.width < 500) return { borderCol: 'col-0', formCol: 'col-12' };
  if (screen.width < 700) return { borderCol: 'col-1', formCol: 'col-10' };
  return { borderCol: 'col-3', formCol: 'col-6' };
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
        case 'TypeError':
        default:
          console.error(error);
          if (process.env.NODE_ENV === 'development') {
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
  <q-layout>
    <q-header>
      <q-toolbar class="no-header">
        <q-toolbar-title></q-toolbar-title>
      </q-toolbar>
    </q-header>
    <q-page-container>
      <transition
        appear
        enter-active-class="animated
        slideInUp"
        leave-active-class="animated slideOutDown"
      >
        <q-page padding class="login">
          <div
            :style="`padding-top: ${iconStyle.padding}; padding-bottom: ${iconStyle.padding}`"
          >
            <center>
              <q-img
                src="/bc.png"
                :ratio="1"
                :width="iconStyle.width"
                alt="BalanceCloud"
              />
            </center>
          </div>
          <div class="row">
            <div :class="`${formColumns.borderCol}`" />
            <div
              vertical-align="center"
              :class="`${formColumns.formCol}`"
              style="text-align: center"
            >
              <section v-if="isReady">
                <form novalidate @submit="doLogin">
                  <div class="row">
                    <div class="col">
                      <q-input
                        v-model="form.username"
                        data-testid="username"
                        dense
                        class="form-control"
                        type="text"
                        autocomplete="username"
                        autocorrect="off"
                        autocapitalize="off"
                        spellcheck="false"
                        placeholder="Username"
                      />
                      <input-password
                        v-model="form.password"
                        data-testid="password"
                        dense
                        class="form-control"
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
                      <!-- <div v-if="isShowingPassword" class="row">
                        <div
                          class="text-left col"
                          style="margin-bottom: 1rem; opacity: 0.5"
                        >
                          {{ form.password }}
                        </div>
                      </div> -->
                    </div>
                  </div>
                  <div class="row">
                    <div class="col">
                      <input type="submit" style="display: none" />
                      <q-btn
                        ripple
                        color="primary"
                        class="form-control full-width"
                        type="submit"
                        :disabled="isSigningIn"
                        @click="doLogin"
                      >
                        Sign in
                      </q-btn>
                    </div>
                  </div>
                  <div class="row">
                    <div class="col">
                      <q-btn
                        outline
                        ripple
                        color="primary"
                        class="form-control no-margin full-width"
                        @click="doSendPasswordReset"
                      >
                        Forgot password?
                      </q-btn>
                    </div>
                  </div>
                  <div class="row">
                    <div class="col">
                      <div
                        style="
                          margin-top: 0.5rem;
                          margin-bottom: 0.5rem;
                          font-size: 0.75rem;
                        "
                      >
                        Not signed up yet?
                      </div>
                      <q-btn
                        flat
                        ripple
                        color="primary"
                        class="form-control no-margin"
                        @click="$router.push('signup')"
                      >
                        Sign up now for free
                      </q-btn>
                    </div>
                  </div>
                </form>
              </section>
              <section v-else data-testid="sign-in-loading">
                <q-linear-progress indeterminate size="md" color="primary" />
              </section>
            </div>
            <div :class="`${formColumns.borderCol}`" />
          </div>
          <div v-if="screen.height > 500" class="row balance-footer">
            <div class="col">
              <div style="font-size: 0.875rem; text-align: center">
                Need help?<br />
                <router-link to="contact"> Tap here to contact us </router-link>
              </div>
            </div>
          </div>
        </q-page>
      </transition>
    </q-page-container>
  </q-layout>
</template>

<style lang="scss">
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
