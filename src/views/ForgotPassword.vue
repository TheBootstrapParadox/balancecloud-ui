<script setup lang="ts">
import {
  ref, reactive, watch, inject
} from 'vue';
import { useRouter } from 'vue-router';

import api from 'src/api';
import { Messages } from 'src/utils/messages';
import PInputText from 'primevue/inputtext';
import ToggleSwitch from 'primevue/toggleswitch';
import AppButton from 'src/components/ui/AppButton.vue';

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
  if (hasSignedUpWithEmail.value ? !form.email : !form.username) {
    $messages.warn(hasSignedUpWithEmail.value ? 'Enter your email.' : 'Enter your username.');
    return;
  }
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
  <div class="screen">
    <Transition appear name="rise">
      <div class="page page--padded page--screen login">
        <div class="narrow text-center">
          <h2 class="brand">BalanceCloud</h2>
          <section>
            <div class="toggle-line">
              Do we have your email address?
              <!-- The test id goes on the input, which is what a tap reaches. -->
              <ToggleSwitch
                v-model="hasSignedUpWithEmail"
                aria-label="Do we have your email address?"
                :pt="{ input: { 'data-testid': 'email-or-username' } }"
              />
            </div>
            <form novalidate @submit.prevent="doSendPasswordResetRequest">
              <div class="field form-control">
                <div class="field__control">
                  <PInputText
                    v-if="!hasSignedUpWithEmail"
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
                  <PInputText
                    v-else
                    v-model="form.email"
                    data-testid="email"
                    class="field__input"
                    type="email"
                    autocomplete="email"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    placeholder="Email Address"
                  />
                </div>
              </div>
              <AppButton
                color="primary"
                class="form-control full-width"
                type="submit"
                :disabled="isSendingRequest"
              >
                Submit
              </AppButton>
              <p v-if="hasSignedUpWithEmail" class="hint">
                If you do not know if we have your email, switch the
                toggle above and provide your username.
              </p>
              <p v-else class="hint">
                If you forgot your username, switch the toggle above and
                provide your email address. If you did not provide an
                email when signing up, please tap below to contact us.
              </p>
            </form>
          </section>
        </div>
        <div class="balance-footer">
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
