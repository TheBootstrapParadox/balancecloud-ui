<script setup lang="ts">
import {
  ref, reactive, computed, inject
} from 'vue';
import { useStore } from 'vuex';
import { useRouter } from 'vue-router';

import type { Messages } from 'src/utils/messages';

const $router = useRouter();
const $store = useStore();
const $messages = inject<Messages>('messages');

const isReady = ref(false);
const isSigningIn = ref(false);
const isShowingPassword = ref(false);
const form = reactive<{ username: string; password: string }>({
  username: '',
  password: ''
});
const showForgotPasswordControl = computed(() => true);

const initialize = () => {
  if ($store.getters.isAuthenticated) {
    $router.replace('/app/accounts');
    return;
  }
  if ($store.getters.refreshToken) {
    console.debug($store.getters.refreshToken);
    $store
      .dispatch('refreshOauthToken')
      .then(() => $store.dispatch('getSelf'))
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
  const settings = await $store.dispatch('fetchSettings', true);
  if (settings.defaultAccount && settings.defaultAccount !== '') {
    // go to default account
    await $store.dispatch('getAccounts');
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
    await $store.dispatch('getOauthToken', form);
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
          <div class="row">
            <div class="col-1" />
            <div
              class="col-10"
              vertical-align="center"
              style="text-align: center"
            >
              <div style="margin-bottom: 1rem; margin-top: 2rem">
                <h2 class="q-my-md">BalanceCloud</h2>
              </div>
              <section v-if="isReady">
                <div style="margin-bottom: 1rem">Sign in to your account</div>
                <form novalidate @submit="doLogin">
                  <div class="row">
                    <div class="col">
                      <q-input
                        v-model="form.username"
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
                        dense
                        class="form-control"
                        autocomplete="current-password"
                        autocorrect="off"
                        autocapitalize="off"
                        :type="isShowingPassword ? 'text' : 'password'"
                        placeholder="Password"
                        :password-visibility="isShowingPassword"
                        @toggle-password="isShowingPassword = !isShowingPassword"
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
                        v-if="showForgotPasswordControl"
                        flat
                        ripple
                        color="primary"
                        class="form-control"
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
                          margin-top: 1rem;
                          margin-bottom: 1rem;
                          font-size: 0.75rem;
                        "
                      >
                        Not signed up yet?
                      </div>
                      <q-btn
                        flat
                        ripple
                        color="primary"
                        class="form-control"
                        @click="$router.push('signup')"
                      >
                        Sign up now for free
                      </q-btn>
                    </div>
                  </div>
                </form>
              </section>
              <section v-else>
                <q-linear-progress indeterminate size="md" color="primary" />
              </section>
            </div>
            <div class="col-1" />
          </div>
          <div class="row balance-footer">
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
  }

  &.page--material {
    .form-control {
      margin-bottom: 1rem;
    }
  }

  .balance-footer {
    width: 100%;
    position: absolute;
    bottom: 2rem;
  }
}
</style>
