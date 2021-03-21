<template>
  <v-ons-page class="login">
    <v-ons-row
      vertical-align="center"
      style="height:50%;"
    >
      <v-ons-col
        vertical-align="center"
        width="50px"
      />
      <v-ons-col
        vertical-align="center"
        style="text-align: center;"
      >
        <div style="margin-bottom: 10px;">
          <h2>BalanceCloud</h2>
        </div>
        <div style="margin-bottom: 10px;">
          Sign in to your account
        </div>
        <form novalidate @submit="doLogin">
          <v-ons-row>
            <v-ons-col>
              <v-ons-input
                v-model="form.username"
                class="form-control"
                type="text"
                autocomplete="username"
                autocorrect="off"
                autocapitalize="off"
                spellcheck="false"
                placeholder="Username"
              />
              <password-input
                v-model="form.password"
                class="form-control"
                autocomplete="current-password"
                autocorrect="off"
                autocapitalize="off"
                type="password"
                placeholder="Password"
              />
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <input type="submit" style="display: none;" />
              <v-ons-button
                ripple
                class="form-control"
                type="submit"
                :disabled="signingIn"
                @click="doLogin"
              >
                Sign in
              </v-ons-button>
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <v-ons-button v-if="showForgotPasswordControl"
                modifier="quiet"
                class="form-control"
                @click="doSendPasswordReset"
              >
                Forgot password?
              </v-ons-button>
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <div style="margin-top:1rem;margin-bottom:1rem;font-size:0.75rem;">
                Not signed up yet?
              </div>
              <v-ons-button
                modifier="outline"
                class="form-control"
                @click="$router.push('signup')"
              >
                Sign up now for free
              </v-ons-button>
            </v-ons-col>
          </v-ons-row>
        </form>
      </v-ons-col>
      <v-ons-col
        vertical-align="center"
        width="50px"
      />
    </v-ons-row>
    <v-ons-row
      vertical-align="bottom"
      style="height:40%;"
    >
      <v-ons-col>
        <div style="font-size:0.875rem; text-align: center;">
          Need help?<br />
          <router-link to="contact">
            Tap here to contact us
          </router-link>
        </div>
      </v-ons-col>
    </v-ons-row>
    <v-ons-row
      vertical-align="bottom"
      style="height:10%;"
    />
  </v-ons-page>
</template>

<script>
export default {
  name: 'SignIn',
  components: {
    PasswordInput: ()=>import('@/components/PasswordInput')
  },
  props: {},
  data() {
    return {
      signingIn: false,
      form: {
        username: null,
        password: null,
      },
    }
  },
  computed: {
    showForgotPasswordControl() {
      return false
    }
  },
  watch: {},
  created() {
    if (this.$store.getters.isAuthenticated) {
      this.$router.replace('/accounts')
    }
  },
  mounted() {},
  methods: {
    async doSendPasswordReset() {
      //
    },
    async doLogin($evt){
      if ($evt) {
        try {
          $evt.preventDefault()
          $evt.stopPropagation()
        } catch(e) {
          console.warn(e)
        }
      }
      this.signingIn = true
      try {
        const response = await this.$store.dispatch('getOauthToken',this.form)
        const settings = await this.$store.dispatch('fetchSettings', true)
        if (settings.defaultAccount && settings.defaultAccount !== "") {
          // go to default account
          await this.$store.dispatch('getAccounts')
          this.$router.replace(`/accounts/${settings.defaultAccount}`)
        } else {
          // go to home
          this.$router.replace('/accounts')
        }
        this.signingIn = false
      } catch(error) {
        if (typeof error != 'string') {
          switch (error.name) {
            case 'TypeError':
            default:
              console.error(error)
              if (process.env.NODE_ENV == 'development') {
                this.$ons.notification.toast(`An unexpected error has occurred. Please try again.<br>Error: ${error.message} (${error.name}) at ${error.fileName}:${error.lineNumber}`, { timeout: 5000 })
              } else {
                this.$ons.notification.toast(`An unexpected error has occurred. Please try again.`, { timeout: 5000 })
              }
          }
        } else {
          this.$ons.notification.toast(error, { timeout: 5000 })
        }
        this.signingIn = false
      }
    },
  },
}
</script>

<style lang="scss">
  .login {

    .form-control {
      width: 100%;
      margin-bottom:0.5rem;
    }

    &.page--material {

      .form-control {
        margin-bottom:1rem;
      }
    }

  }
</style>
