<script setup lang="ts">
import {
  ref, reactive, watch, inject
} from 'vue';
import { useRouter } from 'vue-router';

import api from 'src/api';
import { Messages } from 'src/utils/messages';

// INJECTIONS
const $router = useRouter();
const $messages = inject<Messages>('messages');

// VM VARIABLES

const isSendingRequest = ref<boolean>(false);
const hasSignedUpWithEmail = ref<boolean>(true);
const form = reactive({
  username: null,
  email: null
});

watch(
  () => hasSignedUpWithEmail.value,
  (isEmail) => {
    if (isEmail) {
      form.username = null;
    } else {
      form.email = null;
    }
  }
);

// EVENT HANDLERS

const doGoBack = () => {
  $router.go(-1);
};

const doSendPasswordResetRequest = () => {
  api
    .post('/forgotpassword', form)
    .then(({ data }) => {
      $messages.show(data.message);
      doGoBack();
    })
    .catch((error) => {
      if (error.response) {
        switch (error.response.status) {
          case 404:
            $messages.error(error.response.data?.message);
            break;
          default:
            $messages.error(error.response.data?.error);
        }
      } else {
        $messages.error(
          'An unexpected error has occurred. Please try again later.'
        );
      }
    });
};
</script>

<template>
  <q-layout>
    <q-page-container>
      <transition
        appear
        enter-active-class="animated slideInUp"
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
              <section>
                <div style="margin-bottom: 1rem">
                  Do we have your email address?
                  <q-toggle v-model="hasSignedUpWithEmail" left-label data-testid="email-or-username" />
                </div>
                <form novalidate @submit="doSendPasswordResetRequest">
                  <div class="row">
                    <div class="col">
                      <q-input
                        v-if="!hasSignedUpWithEmail"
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
                      <q-input
                        v-else
                        v-model="form.email"
                        data-testid="email"
                        dense
                        class="form-control"
                        type="email"
                        autocomplete="email"
                        autocorrect="off"
                        autocapitalize="off"
                        spellcheck="false"
                        placeholder="Email Address"
                      />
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
                        :disabled="isSendingRequest"
                        @submit.stop="doSendPasswordResetRequest"
                      >
                        Submit
                      </q-btn>
                    </div>
                  </div>
                  <div class="row">
                    <div class="col" style="margin-top: 1rem">
                      <p v-if="hasSignedUpWithEmail">
                        If you do not know if we have your email, switch the
                        toggle above and provide your username.
                      </p>
                      <p v-else>
                        If you forgot your username, switch the toggle above and
                        provide your email address. If you did not provide an
                        email when signing up, please tap below to contact us.
                      </p>
                    </div>
                  </div>
                </form>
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
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2rem;
  }
}
</style>
