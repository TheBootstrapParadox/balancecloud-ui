<script setup lang="ts">
import {
  inject, onMounted, reactive, ref
} from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from 'src/stores/authStore';

import { Messages } from 'src/utils/messages';
import PInputText from 'primevue/inputtext';
import AppButton from 'src/components/ui/AppButton.vue';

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
  if (!form.username || !form.password) {
    $messages.warn('Enter a username and password.');
    return;
  }
  isRegistering.value = true;
  try {
    await authStore.registerUser(form);
    await authStore.getOauthToken(form);

    $messages.show('New User created. You may now log in.');
    $router.replace('/app/accounts');
    isRegistering.value = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    const { response } = error;
    if (response?.status === 400) {
      $messages.warn(response.data?.message);
    } else {
      $messages.apiError(error);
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
    $router.replace('/app/accounts');
  }
});
</script>

<template>
  <div class="screen">
    <Transition appear name="rise">
      <div class="page page--padded page--screen sign-up">
        <div class="narrow text-center">
          <h2 class="brand">BalanceCloud</h2>
          <div class="sign-up__title">Sign Up</div>
          <form novalidate @submit.prevent.stop="doRegister">
            <div :loading="isRegistering">
              <div class="field form-control">
                <div class="field__control">
                  <PInputText
                    v-model="form.username"
                    data-testid="username"
                    name="username"
                    class="field__input"
                    required
                    autocomplete="username"
                    type="text"
                    autocorrect="off"
                    autocapitalize="off"
                    spellcheck="false"
                    placeholder="Username (used to sign in)"
                  />
                </div>
              </div>
              <input-password
                v-model="form.password"
                data-testid="password"
                name="password"
                required
                autocomplete="new-password"
                type="password"
                placeholder="Password"
                :password-visibility="isShowingPassword"
                @keyup.enter="doRegister"
                @toggle-password="isShowingPassword = !isShowingPassword"
              />
              <div v-if="isShowingPassword" class="revealed">
                {{ form.password }}
              </div>
            </div>
            <p class="fine-print">
              <!--
                By registering for this early bird app,
                you agree to basic privacy information.
              -->
            </p>
            <AppButton
              color="primary"
              class="form-control full-width"
              @click="doRegister"
            >
              Sign up
            </AppButton>
            <AppButton
              flat
              color="primary"
              class="form-control full-width"
              @click="doCancel"
            >
              Cancel
            </AppButton>
            <p>
              <strong>Optional Information</strong>
            </p>

            <p class="fine-print">
              The following fields are optional. Filling them in does
              allow BalanceCloud to contact you if the need arises (for
              example, if you forgot your password), and all of your
              personal information is kept private.
            </p>
              <div class="field form-control">
                <div class="field__control">
                  <PInputText
                    v-model="form.name"
                    data-testid="name"
                    name="name"
                    class="field__input"
                    autocomplete="first-name"
                    type="text"
                    autocorrect="yes"
                    autocapitalize="word"
                    spellcheck="false"
                    placeholder="Your name (optional)"
                  />
                </div>
              </div>

              <div class="field form-control">
                <div class="field__control">
                  <PInputText
                    v-model="form.email"
                    data-testid="email"
                    name="email"
                    class="field__input"
                    required
                    autocomplete="email"
                    type="email"
                    placeholder="Email (optional)"
                  />
                </div>
              </div>
          </form>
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
.sign-up {
  h2 {
    color: var(--brand-secondary);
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
