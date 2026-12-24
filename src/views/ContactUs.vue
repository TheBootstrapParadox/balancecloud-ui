<script setup lang="ts">
import {
  ref, reactive, inject, computed, onMounted, onBeforeUnmount
} from 'vue';
import { useUserStore } from 'src/stores/userStore';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useAppStore } from 'src/stores/appStore';
import type { Messages } from 'src/utils/messages';
import { useRouter } from 'vue-router';
import Card from 'primevue/card';
import ButtonGroup from 'primevue/buttongroup';
import { Screen } from 'src/ui/screen';
import AppButton from 'src/components/ui/AppButton.vue';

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
const userStore = useUserStore();
const toolbarStore = useToolbarStore();
const appStore = useAppStore();
const $router = useRouter();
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
  name: '',
  email: '',
  subject: '',
  message: '',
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
const isNameDisabled = computed(() => !!userStore.currentUser?.name);
const isEmailDisabled = computed(() => !!userStore.currentUser?.email);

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
  contactForm.meta = {
    app: {
      packageName: 'BalanceCloud',
      version: {
        versionNumber: import.meta.env.VITE_VERSION,
        versionCode: 'PWA-Web'
      }
    }
  };
}
function addUser() {
  try {
    const { name, email } = userStore.currentUser;
    contactForm.name = name;
    contactForm.email = email;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    // Do nothing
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
  toolbarStore.addToolbarActionButton({
    button: {
      name: 'Send',
      icon: 'send',
      dataButtonType: 'toolbar-save-button',
      clickHandler: doSendForm
    },
    end: true
  });
});

onBeforeUnmount(() => {
  toolbarStore.removeToolbarActionButton('Send');
});

const initialize = () => {
  addMetaData();
  addUser();
};

initialize();
</script>

<template>
  <div class="scroll-area" :style="`height:calc(100dvh - ${appStore.appHeaderHeight}px);`">
    <Transition appear name="drop">
      <div class="page page--padded contact-us">
        <Card>
          <template #content>
            <template v-if="noLayout">
              <p class="heading">
                Contact Us
              </p>
              <p>
                Have any thoughts or need help? Let us know!
              </p>
            </template>
            <div class="stack">
              <input-text
                v-model="contactForm.name"
                data-testid="contact-name"
                type="text"
                placeholder="Name"
                :autocapitalize="'words'"
                :autocomplete="'name'"
                :disabled="isNameDisabled"
                spellcheck="true"
                class="form-item"
                :input-id="`input-name`"
              />

              <input-text
                v-model="contactForm.email"
                data-testid="contact-email"
                type="email"
                placeholder="E-mail"
                :autocomplete="'email'"
                :disabled="isEmailDisabled"
                class="form-item"
                :input-id="`input-email`"
              />

              <input-select
                v-model="contactForm.subject"
                data-testid="contact-subject"
                :options="messageSubjects"
                :input-id="`input-subject`"
                placeholder="Subject"
              />

              <input-text
                v-model="contactForm.message"
                data-testid="contact-message"
                filled
                type="textarea"
              />

              <div v-if="shouldShowBugInstructions" data-testid="bug-instructions">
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
            </div>
            <div v-if="noLayout || Screen.gt.sm" class="actions">
              <ButtonGroup class="button-group">
                <AppButton flat color="info" icon="close" label="Cancel" @click="$router.go(-1)" />
                <AppButton flat color="primary" icon="send" label="Send" @click="doSendForm" />
              </ButtonGroup>
            </div>
          </template>
        </Card>
      </div>
    </Transition>
  </div>
</template>

<style>
.contact-us {
  .form-item {
    width: 100%;
  }

  .danger {
    margin-top: 1rem;
  }
}
</style>
