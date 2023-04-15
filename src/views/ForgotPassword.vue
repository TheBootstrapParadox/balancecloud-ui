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
        <q-page padding class="login">
          <div class="row">
            <div class="col-1" />
            <div
              class="col-10"
              vertical-align="center"
              style="text-align: center"
            >
              <div style="margin-bottom: 1rem; margin-top: 2rem;">
                <h2 class="q-my-md">BalanceCloud</h2>
              </div>
              <section v-if="isReady">
                <div style="margin-bottom: 1rem">
                  Do we have your email address?
                  <q-toggle
                    v-model="hasSignedUpWithEmail"
                    left-label
                  />
                </div>
                <form novalidate @submit="doSendPasswordResetRequest">
                  <div class="row">
                    <div class="col">
                      <q-input
                        v-if="!hasSignedUpWithEmail"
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
                      <q-input
                        v-else
                        v-model="form.email"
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
                        @submit="doSendPasswordResetRequest"
                      >
                        Submit
                      </q-btn>
                    </div>
                  </div>
                  <div class="row">
                    <div class="col" style="margin-top: 1rem;">
                      <p v-if="hasSignedUpWithEmail">
                        If you do not know if we have your email, switch the toggle
                        above and provide your username.
                      </p>
                      <p v-else>
                        If you forgot your username, switch the toggle above and provide
                        your email address. If you did not provide an email when signing
                        up, please tap below to contact us.
                      </p>
                    </div>
                  </div>
                </form>
              </section>
              <section v-else>
                <q-linear-progress
                  indeterminate
                  size="md"
                  color="primary"
                />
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

<script>
import api from 'src/api';

export default {
  name: 'ForgotPassword',
  data() {
    return {
      isReady: false,
      isSendingRequest: false,
      hasSignedUpWithEmail: true,
      form: {
        username: null,
        email: null
      }
    };
  },
  computed: {
    backArrowIcon() {
      return `arrow_back${this.$q.platform.is.ios ? '_ios' : ''}`;
    }
  },
  watch: {
    hasSignedUpWithEmail(isEmail) {
      if (isEmail) this.form.username = null;
      else this.form.email = null;
    }
  },
  created() {
    this.isReady = true;
  },
  methods: {
    doGoBack() {
      this.$router.go(-1);
    },

    doSendPasswordResetRequest($evt) {
      $evt?.preventDefault();
      $evt?.stopPropagation();

      api.post('/forgotpassword', this.form)
        .then(({ data }) => {
          this.$messages.show(data.message);
          this.doGoBack();
        }).catch((error) => {
          if (error.response) {
            switch (error.response.status) {
              case 404:
                this.$messages.error(error.response.data?.message);
                break;
              default:
                this.$messages.error(error.response.data?.error);
            }
          } else {
            this.$message.error('An unexpected error has occurred. Please try again later.');
          }
        });
    }
  }
};
</script>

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
