<script setup lang="ts">
import {
  ref, reactive, inject, computed, onMounted, onBeforeUnmount
} from 'vue';
import { useStore } from 'vuex';
import type { Messages } from 'src/utils/messages';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';

import api from 'src/api';

// TYPE DEFINITIONS
type ContactForm = {
    name: string,
    email: string,
    subject: string,
    message: string,
    meta: Record<string, string | number | object>
};

// INJECTIONS
const $store = useStore();
const $router = useRouter();
const $q = useQuasar();
const $messages = inject<Messages>('messages');

// PROPS / EMITS
withDefaults(
  defineProps<{
    noLayout?: boolean;
    }>(),
  {
    noLayout: false
  }
);

// VM VARIABLES
const contactForm = reactive<ContactForm>({
  name: null,
  email: null,
  subject: null,
  message: null,
  meta: null
});

const sending = ref(false);

const instructionsStyle = 'font-family: "Courier New", Courier, monospace;';
const messageSubjects = [
  'General Feedback',
  'Feature Request',
  'Bug Report'
];
const shouldShowBugInstructions = computed(() => contactForm.subject?.includes('Bug'));
const isNameDisabled = computed(() => !!$store.getters.currentUser?.name);
const isEmailDisabled = computed(() => !!$store.getters.currentUser?.email);

// EVENT HANDLERS
function doSendForm() {
  if (!validateForm()) {
    $messages.warn('Please fill out all fields.');
  } else if (!sending.value) {
    sending.value = true;
    api.post('contact-us', contactForm)
      .then(() => {
        $messages.show('Message sent successfully.', 'success');
        $router.go(-1);
      })
      .catch((e) => {
        console.error(e);
        $messages.apiError(e);
        sending.value = false;
      })
      .then(() => {
        sending.value = false;
      });
  }
}

// OTHER FUNCTIONS
async function addMetaData(): Promise<void> {
  if ($q.platform.is.cordova) {
    const versionNumber = await cordova.getAppVersion.getVersionNumber();
    const versionCode = await cordova.getAppVersion.getVersionCode();
    const packageName = await cordova.getAppVersion.getPackageName();
    const app = { packageName, version: { versionNumber, versionCode } };
    const { device } = window as unknown as { device: Record<string, string|boolean> }; // Cordova binds 'device' to the window object
    contactForm.meta = { app, device };
    return;
  }
  contactForm.meta = {
    app: {
      packageName: 'BalanceCloud',
      version: {
        versionNumber: process.env.VERSION,
        versionCode: 'PWA-Web'
      }
    }
  };
}
function addUser() {
  try {
    const { name, email } = $store.getters.currentUser;
    contactForm.name = name;
    contactForm.email = email;
  } catch (e) {
    //
  }
}

function validateForm(): boolean {
  return !!contactForm.name
      && !!contactForm.email
      && !!contactForm.subject
      && !!contactForm.message;
}

// INITIALIZATION / LIFECYCLE HOOKS
onMounted(() => {
  $store.dispatch('addToolbarActionButton', {
    button: {
      name: 'Add',
      icon: 'done',
      dataButtonType: 'toolbar-save-button',
      clickHandler: doSendForm
    },
    end: true
  });
});

onBeforeUnmount(() => {
  $store.dispatch('removeToolbarActionButton', 'Add');
});

const initialize = () => {
  addMetaData();
  addUser();
};

initialize();
</script>

<template>
  <q-scroll-area :style="`height:calc(100vh - ${$store.getters.appHeaderHeight}px);`">
    <transition
      appear
      enter-active-class="animated backInDown"
      leave-active-class="animated backOutDown"
    >
      <q-page padding class="contact-us">
        <q-card>
          <q-card-section>
            <template v-if="noLayout">
              <p class="text-h4 text-weight-bold">
                Contact Us
              </p>
              <p class="text-subtitle">
                Have any thoughts or need help? Let us know!
              </p>
            </template>
            <q-list>
              <q-item>
                <q-item-section>
                  <input-text
                    v-model="contactForm.name"
                    type="text"
                    placeholder="Name"
                    :autocapitalize="'words'"
                    :autocomplete="'name'"
                    :disabled="isNameDisabled"
                    spellcheck="true"
                    class="form-item"
                    :input-id="`input-name`"
                  />
                </q-item-section>
              </q-item>

              <q-item>
                <q-item-section>
                  <input-text
                    v-model="contactForm.email"
                    type="email"
                    placeholder="E-mail"
                    :autocomplete="'email'"
                    :disabled="isEmailDisabled"
                    class="form-item"
                    :input-id="`input-email`"
                  />
                </q-item-section>
              </q-item>

              <q-item>
                <q-item-section>
                  <input-select
                    v-model="contactForm.subject"
                    :options="messageSubjects"
                    :input-id="`input-subject`"
                    placeholder="Subject"
                  />
                </q-item-section>
              </q-item>

              <q-item>
                <q-item-section>
                  <input-text
                    v-model="contactForm.message"
                    filled
                    type="textarea"
                  />
                </q-item-section>
              </q-item>

              <q-item v-if="shouldShowBugInstructions">
                <div class="center" style="display:block;">
                  <p>
                    <strong>Reporting a bug</strong>
                  </p>
                  <p>
                    In order to help us fix the problem, please include the following:
                  </p>
                  <ol>
                    <li>How to reproduce the bug</li>
                    <li>What you expect to happen</li>
                    <li>What actually happened.</li>
                  </ol>
                  <p>
                    For example:
                  </p>
                  <!-- eslint-disable max-len -->
                  <blockquote :style="instructionsStyle">
                    My transactions won't clear<br />
                    To reproduce:<br />
                    1. I opened my Transaction dated 4/11/2022 for $80.00<br />
                    2. I turned on the 'Cleared' switch<br />
                    3. I hit the save button.<br />
                    Expected: When I'm returned to my Transactions list, the transaction disappears<br />
                    Actual: It's still there. It doesn't even say "cleared".
                  </blockquote>
                  <!-- eslint-enable max-len -->
                </div>
              </q-item>
            </q-list>
          </q-card-section>
          <q-card-actions v-if="noLayout">
            <div class="text-right">
              <q-btn flat @click="$router.go(-1)">Cancel</q-btn>
              <q-btn color="primary" @click="doSendForm">Send</q-btn>
            </div>
          </q-card-actions>
        </q-card>
      </q-page>
    </transition>
  </q-scroll-area>
</template>

<style lang="scss">
.contact-us {
  .form-item {
    width: 100%;
  }

  .danger {
    margin-top: 1rem;
  }
}
</style>
