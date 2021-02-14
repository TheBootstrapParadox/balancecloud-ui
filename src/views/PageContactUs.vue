<template>
  <v-ons-page class="contact-us">
    <v-ons-toolbar>
      <div class="left">
        <v-ons-toolbar-button
          icon="fa-angle-left, material: fa-arrow-left"
          @click="$router.go(-1)"
        />
      </div>
      <div class="center">
        Contact Us
      </div>
      <div class="right">
        <v-ons-toolbar-button
          key="Add"
          data-button-type="toolbar-save-button"
          icon="fa-check"
          @click="doSendForm"
        />
      </div>
    </v-ons-toolbar>
    <v-ons-list>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Name</label>
          </v-ons-col>
          <v-ons-col>
            <text-input
              v-model="contactForm.name"
              type="text"
              :autocapitalize="'words'"
              :autocomplete="'name'"
              spellcheck="true"
              class="form-item"
              :input-id="`input-name`"
              placeholder="Name"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>

      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-email`">Email</label>
          </v-ons-col>
          <v-ons-col>
            <text-input
              v-model="contactForm.email"
              type="email"
              :autocomplete="'email'"
              class="form-item"
              :input-id="`input-email`"
              placeholder="Email"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>

      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-subject`">Subject</label>
          </v-ons-col>
          <v-ons-col>
            <select-input
              v-model="contactForm.subject"
              :options="messageSubjects"
              :input-id="`input-subject`"
              placeholder="Subject"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>

      <v-ons-list-item>
        <div class="center">
          <span class="list-item__title">
            Message
          </span>
          <span class="list-item__subtitle">
            <textarea
              v-model="contactForm.message"
              class="form-item textarea"
              rows="6"
            />
          </span>
        </div>
      </v-ons-list-item>

      <v-ons-list-item v-if="showBugInstructions">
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
          <blockquote :style="instructionsStyle">
            My transactions won't clear<br />
            To reproduce:<br />
            1. I opened my Transaction dated 4/11/2022 for $80.00<br />
            2. I turned on the 'Cleared' switch<br />
            3. I hit the save button.<br />
            Expected: When I'm returned to my Transactions list, the transaction disappears<br />
            Actual: It's still there. It doesn't even say "cleared".
          </blockquote>

        </div>
      </v-ons-list-item>
    </v-ons-list>
    <v-ons-modal :visible="sending">
      <p style="text-align: center">
        <loader />
      </p>
    </v-ons-modal>
  </v-ons-page>
</template>

<script>
import api from "@/api"
import SelectInput from "@/components/SelectInput"
import TextInput from "@/components/TextInput"
import Loader from "@/components/Loader"

export default {
  name: 'ContactUs',
  components: {
    SelectInput,
    TextInput,
    Loader,
  },
  props: {},
  data() {
    return {
      sending: false,
      contactForm: {
        name: null,
        email: null,
        subject: null,
        message: null,
        meta: null,
      }
    }
  },
  computed: {
    instructionsStyle() {
      return `font-family:"Courier New", Courier, monospace;`
    },
    messageSubjects() {
      return [
        'General Feedback',
        'Feature Request',
        'Bug Report',
      ]
    },
    showBugInstructions() {
      return this.contactForm.subject && this.contactForm.subject.includes("Bug")
    },
  },
  created() {
    this.addMetadata()
    this.addUser()
  },
  methods: {
    async addMetadata() {
      if (typeof cordova !== 'undefined') {
        const versionNumber = await cordova.getAppVersion.getVersionNumber()
        const versionCode = await cordova.getAppVersion.getVersionCode()
        const packageName = await cordova.getAppVersion.getPackageName()
        const app = { packageName, version: { versionNumber, versionCode } }
        this.contactForm.meta = { app, device }
        console.log(this.contactForm.meta)
      }
    },
    addUser() {
      if (this.$store.getters.currentUser) {
        this.contactForm.name = this.$store.getters.currentUser.name
        this.contactForm.email = this.$store.getters.currentUser.email
      } else {
        console.log('There is no user signed in')
      }
    },
    validateForm() {
      return this.contactForm.name && this.contactForm.email && this.contactForm.subject && this.contactForm.message
    },
    doSendForm() {
      if (!this.validateForm()) {
        this.$messages.warn("Please fill out all fields")
      } else if (!this.sending) {
        this.sending = true
        api.post('contact-us', this.contactForm)
        .then(() => {
          this.$router.go(-1)
        })
        .catch((e) => {
          console.error(e)
          this.$messages.apiError(e)
          this.sending = false
        })
        .then(() => {
          this.sending = false
        })
      }
    },
  },
}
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
