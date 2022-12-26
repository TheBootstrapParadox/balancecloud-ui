<template>
  <q-layout>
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
    <q-page-container>
      <q-page padding class="login">
        <div class="row">
          <div class="col-1" />
          <div
            class="col-10"
            vertical-align="center"
            style="text-align: center"
          >
            <div style="margin-bottom: 10px; margin-top: 40px">
              <h2 class="q-my-md">BalanceCloud</h2>
            </div>
            <div style="margin-bottom: 10px">Sign in to your account</div>
            <form novalidate @submit="doLogin">
              <div class="row">
                <div class="col">
                  <q-input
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
                  <input-password
                    v-model="form.password"
                    dense
                    class="form-control"
                    autocomplete="current-password"
                    autocorrect="off"
                    autocapitalize="off"
                    type="password"
                    placeholder="Password"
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
                    :disabled="signingIn"
                    @click="doLogin"
                  >
                    Sign in
                  </q-btn>
                </div>
              </div>
              <div class="row">
                <div class="col">
                  <q-btn
                    v-if="showForgotPasswordControl"
                    flat
                    ripple
                    color="secondary"
                    class="form-control full-width"
                    @click="doSendPasswordReset"
                  >
                    Forgot password?
                  </q-btn>
                </div>
              </div>
              <div class="row">
                <div class="col">
                  <div
                    style="
                      margin-top: 1rem;
                      margin-bottom: 1rem;
                      font-size: 0.75rem;
                    "
                  >
                    Not signed up yet?
                  </div>
                  <q-btn
                    flat
                    ripple
                    color="primary"
                    class="form-control"
                    @click="$router.push('signup')"
                  >
                    Sign up now for free
                  </q-btn>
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
    </q-page-container>
  </q-layout>
</template>

<script>
export default {
  name: 'SignIn',
  components: {
    InputPassword: () => import('src/components/InputPassword'),
  },
  props: {},
  data() {
    return {
      signingIn: false,
      form: {
        username: null,
        password: null,
      },
    };
  },
  computed: {
    showForgotPasswordControl() {
      return false;
    },
  },
  watch: {},
  created() {
    if (this.$store.getters.isAuthenticated) {
      this.$router.replace('/app/accounts');
    }
  },
  mounted() {},
  methods: {
    async doSendPasswordReset() {
      //
    },
    async doLogin($evt) {
      if ($evt) {
        try {
          $evt.preventDefault();
          $evt.stopPropagation();
        } catch (e) {
          // console.warn(e)
        }
      }
      this.signingIn = true;
      try {
        await this.$store.dispatch('getOauthToken', this.form);
        const settings = await this.$store.dispatch('fetchSettings', true);
        if (settings.defaultAccount && settings.defaultAccount !== '') {
          // go to default account
          await this.$store.dispatch('getAccounts');
          this.$router.replace(`/app/accounts/${settings.defaultAccount}`);
        } else {
          // go to home
          this.$router.replace('/app/accounts');
        }
        this.signingIn = false;
      } catch (error) {
        console.log(error, error.message, JSON.stringify(error.message), error.name, error.data);
        if (typeof error !== 'string') {
          switch (error.name) {
            case 'TypeError':
            default:
              console.error(error);
              if (process.env.NODE_ENV === 'development') {
                this.$messages.warn(
                  `An unexpected error has occurred. Please try again.<br>Error: ${error.message} (${error.name}) at ${error.fileName}:${error.lineNumber}`,
                );
              } else {
                this.$messages.warn(
                  'An unexpected error has occurred. Please try again.',
                );
              }
          }
        } else {
          this.$messages.warn(error);
        }
        this.signingIn = false;
      }
    },
  },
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
