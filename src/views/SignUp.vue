<script setup lang="ts">
import {
  inject, onMounted, reactive, ref
} from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/authStore';

import { Messages } from 'src/utils/messages';

// TYPE DEFINITIONS
interface SignUpForm {
  username: string;
  password: string;
  name: string;
  email: string;
}

// INJECTIONS
const authStore = useAuthStore();
const $router = useRouter();
const $messages = inject<Messages>('messages');

// PROPS / EMITS

// VM VARIABLES
const form = reactive<SignUpForm>({
  username: '',
  password: '',
  name: '',
  email: ''
});

const isRegistering = ref<boolean>(false);
const isShowingPassword = ref<boolean>(false);

// EVENT HANDLERS

const doRegister = async () => {
  isRegistering.value = true;
  try {
    await authStore.registerUser(form);
    await authStore.getOauthToken(form);

    $messages.show('New User created. You may now log in.');
    $router.replace('/accounts');
    isRegistering.value = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const { response } = error;
    if (response.status === 400) {
      const { data } = response;
      if (data.errors) {
        // errors = data.errors;
        $messages.warn(data.message);
      } else {
        $messages.warn(response.message);
      }
    }
    isRegistering.value = false;
  }
};

const doCancel = () => {
  $router.go(-1);
};
// OTHER FUNCTIONS

// INITIALIZATION / LIFECYCLE HOOKS

onMounted(() => {
  if (authStore.isAuthenticated) {
    $router.replace('/accounts');
  }
});
</script>

<template>
  <q-layout>
    <q-page-container>
      <transition
        appear
        enter-active-class="animated slideInUp"
        leave-active-class="animated slideOutDown"
      >
        <q-page padding class="sign-up">
          <div class="row" style="height: 50%">
            <div class="col-1" />
            <div class="col-10" style="text-align: center">
              <div style="margin-bottom: 1rem; margin-top: 2rem">
                <h2 class="q-my-md">BalanceCloud</h2>
              </div>
              <div style="margin-bottom: 1rem">Sign Up</div>
              <form novalidate @submit.prevent.stop="doRegister">
                <div class="row" :loading="isRegistering">
                  <div class="col">
                    <q-input
                      v-model="form.username"
                      data-testid="username"
                      name="username"
                      dense
                      required
                      autocomplete="username"
                      class="form-control"
                      type="text"
                      autocorrect="off"
                      autocapitalize="off"
                      spellcheck="false"
                      placeholder="Username (used to sign in)"
                    />
                    <input-password
                      v-model="form.password"
                      data-testid="password"
                      name="password"
                      dense
                      class="form-control"
                      required
                      autocomplete="new-password"
                      type="password"
                      placeholder="Password"
                      :password-visibility="isShowingPassword"
                      @keyup.enter="doRegister"
                      @toggle-password="isShowingPassword = !isShowingPassword"
                    />
                    <div v-if="isShowingPassword" class="row">
                      <div
                        class="text-left col"
                        style="margin-bottom: 1rem; opacity: 0.5"
                      >
                        {{ form.password }}
                      </div>
                    </div>
                  </div>
                </div>
                <div class="row">
                  <div class="col">
                    <p class="fine-print">
                      <!--
                        By registering for this early bird app,
                        you agree to basic privacy information.
                      -->
                    </p>
                    <input type="submit" style="display: none" />
                    <q-btn
                      color="primary"
                      class="form-control full-width"
                      @click="doRegister"
                    >
                      Sign up
                    </q-btn>
                    <q-btn
                      flat
                      color="primary"
                      class="form-control full-width"
                      @click="doCancel"
                    >
                      Cancel
                    </q-btn>
                  </div>
                </div>
                <div class="row">
                  <div class="col">
                    <p>
                      <strong>Optional Information</strong>
                    </p>

                    <p class="fine-print">
                      The following fields are optional. Filling them in does
                      allow BalanceCloud to contact you if the need arises (for
                      example, if you forgot your password), and all of your
                      personal information is kept private.
                    </p>
                    <q-input
                      v-model="form.name"
                      data-testid="name"
                      name="name"
                      autocomplete="first-name"
                      class="form-control"
                      type="text"
                      autocorrect="yes"
                      autocapitalize="word"
                      spellcheck="false"
                      placeholder="Your name (optional)"
                    />

                    <q-input
                      v-model="form.email"
                      data-testid="email"
                      name="email"
                      required
                      autocomplete="email"
                      class="form-control"
                      type="email"
                      placeholder="Email (optional)"
                    />
                  </div>
                </div>
              </form>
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
.sign-up {
  h2 {
    color: $secondary;
  }
  .form-control {
    margin-bottom: 0.5rem;
  }
  .fine-print {
    font-size: 9px;
    margin-bottom: 1.5rem;
  }

  .balance-footer {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 2rem;
  }
}
</style>
