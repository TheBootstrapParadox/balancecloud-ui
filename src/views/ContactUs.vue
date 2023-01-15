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

              <q-item v-if="showBugInstructions">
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

<script>
import api from 'src/api';
import InputSelect from 'src/components/InputSelect';
import InputText from 'src/components/InputText';

export default {
  name: 'ContactUs',
  components: {
    InputSelect,
    InputText
  },
  props: {
    noLayout: Boolean
  },
  data() {
    return {
      sending: false,
      contactForm: {
        name: null,
        email: null,
        subject: null,
        message: null,
        meta: null
      }
    };
  },
  computed: {
    hasNoLayout() {
      return this.noLayout;
    },
    instructionsStyle() {
      return 'font-family: "Courier New", Courier, monospace;';
    },
    messageSubjects() {
      return [
        'General Feedback',
        'Feature Request',
        'Bug Report'
      ];
    },
    showBugInstructions() {
      return this.contactForm.subject && this.contactForm.subject.includes('Bug');
    },
    isNameDisabled() {
      return !!this.$store.getters.currentUser?.name;
    },
    isEmailDisabled() {
      return !!this.$store.getters.currentUser?.email;
    }
  },
  created() {
    this.addMetadata();
    this.addUser();
  },
  mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType: 'toolbar-save-button',
        clickHandler: this.doSendForm
      },
      end: true
    });
  },
  beforeDestroy() {
    this.$store.dispatch('removeToolbarActionButton', 'Add');
  },
  methods: {
    async addMetadata() {
      if (this.$q.platform.is.cordova) {
        const versionNumber = await cordova.getAppVersion.getVersionNumber();
        const versionCode = await cordova.getAppVersion.getVersionCode();
        const packageName = await cordova.getAppVersion.getPackageName();
        const app = { packageName, version: { versionNumber, versionCode } };
        const { device } = window; // Cordova binds 'device' to the window object
        this.contactForm.meta = { app, device };
        return;
      }
      this.contactForm.meta = {
        app: {
          packageName: 'BalanceCloud',
          version: {
            versionNumber: process.env.VERSION,
            versionCode: 'PWA-Web'
          }
        }
      };
    },
    addUser() {
      try {
        const { name, email } = this.$store.getters.currentUser;
        this.contactForm.name = name;
        this.contactForm.email = email;
      } catch (e) {
        //
      }
    },
    validateForm() {
      return this.contactForm.name
        && this.contactForm.email
        && this.contactForm.subject
        && this.contactForm.message;
    },
    doSendForm() {
      if (!this.validateForm()) {
        this.$messages.warn('Please fill out all fields.');
      } else if (!this.sending) {
        this.sending = true;
        api.post('contact-us', this.contactForm)
          .then(() => {
            this.$messages.show('Message sent successfully.');
            this.$router.go(-1);
          })
          .catch((e) => {
            console.error(e);
            this.$messages.apiError(e);
            this.sending = false;
          })
          .then(() => {
            this.sending = false;
          });
      }
    }
  }
};
</script>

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
