<template>
  <q-layout>
    <q-header>
      <q-bar
        v-if="$q.platform.is.electron"
        class="q-electron-drag bg-white color-primary"
      >
        <q-btn
          flat
          icon="close"
          @click="$q.electron.remote.BrowserWindow.getFocusedWindow().close()"
        />
      </q-bar>
      <q-toolbar v-else class="no-header">
        <q-btn
          flat
          dense
          round
          aria-label="Back"
          :icon="backArrowIcon"
          @click="doGoBack"
        />
      </q-toolbar>
    </q-header>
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
              <form novalidate @submit="doRegister">
                <div class="row" :loading="registering">
                  <div class="col">
                    <q-input
                      v-model="form.username"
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
                    <errors
                      v-if="errors.username"
                      class="error"
                      :errors="errors.username"
                    />
                    <input-password
                      v-model="form.password"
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
                    <errors
                      v-if="errors.password"
                      class="error"
                      :errors="errors.password"
                    />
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
                      name="name"
                      autocomplete="first-name"
                      class="form-control"
                      type="text"
                      autocorrect="yes"
                      autocapitalize="word"
                      spellcheck="false"
                      placeholder="Your name (optional)"
                    />
                    <errors
                      v-if="errors.name"
                      class="error"
                      :errors="errors.name"
                    />
                    <q-input
                      v-model="form.email"
                      name="email"
                      required
                      autocomplete="email"
                      class="form-control"
                      type="email"
                      placeholder="Email (optional)"
                    />
                    <errors
                      v-if="errors.email"
                      class="error"
                      :errors="errors.email"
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

<script>
import Errors from 'src/components/FormErrors';

export default {
  name: 'SignUp',
  components: {
    Errors
  },
  props: {},
  data() {
    return {
      errors: {},
      registering: false,
      isShowingPassword: false,
      form: {
        email: null,
        password: null
      }
    };
  },
  computed: {
    backArrowIcon() {
      return `arrow_back${this.$q.platform.is.ios ? '_ios' : ''}`;
    }
  },
  created() {
    if (this.$store.getters.isAuthenticated) {
      this.$router.replace('/accounts');
    }
  },
  methods: {
    async doRegister($evt) {
      try {
        $evt.preventDefault();
        $evt.stopPropagation();
      } catch (e) {
        // console.warn(e)
      }
      this.registering = true;
      try {
        await this.$store.dispatch('registerUser', this.form);
        await this.$store.dispatch('getOauthToken', this.form);

        this.$messages.show('New User created. You may now log in.', {
          timeout: 4000
        });
        this.$router.replace('/accounts');
        this.registering = false;
      } catch (error) {
        const { response } = error;
        if (response.status === 400) {
          const { data } = response;
          if (data.errors) {
            this.errors = data.errors;
            this.$messages.warn(data.message);
          } else {
            this.$messages.warn(response.message);
          }
        }
        this.registering = false;
      }
    },
    doCancel() {
      this.$router.go(-1);
    },
    doGoBack() {
      this.$router.go(-1);
    }
  }
};
</script>

<style lang="scss">
.sign-up {
  .form-control {
    margin-bottom: 0.5rem;
  }
  .fine-print {
    font-size: 9px;
    margin-bottom: 1.5rem;
  }

  .balance-footer {
    width: 100%;
    position: absolute;
    bottom: 2rem;
  }
}
</style>
