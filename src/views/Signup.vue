<template>
  <v-ons-page class="sign-up">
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
          Sign Up
        </div>
        <form novalidate @submit="doRegister">
          <v-ons-row :loading="registering">
            <v-ons-col>
              <v-ons-input
                name="username"
                v-model="form.username"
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
                class="error"
                v-if="errors.username"
                :errors="errors.username"
              />
              <password-input
                name="password"
                v-model="form.password"
                class="form-control"
                required
                autocomplete="new-password"
                type="password"
                placeholder="Password"
                @keyup.enter="doRegister"
              />
              <errors
                class="error"
                v-if="errors.password"
                :errors="errors.password"
              />
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <p class="fine-print">
                <!--
                  By registering for this early bird app, you agree to basic privacy information.
                -->
              </p>
              <input type="submit" style="display: none;" />
              <v-ons-button
                modifier="primary"
                class="form-control"
                @click="doRegister"
              >
                Sign up
              </v-ons-button>
              <v-ons-button
                modifier="quiet"
                class="form-control"
                @click="doCancel"
              >
                Cancel
              </v-ons-button>
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <p>
                <strong>Optional Information</strong>
              </p>

              <p class="fine-print">
                The following fields are optional.
                Filling them in does allow BalanceCloud to contact you if the need arises, but
                your personal information is kept private.
              </p>
              <v-ons-input
                name="name"
                v-model="form.name"
                autocomplete="first-name"
                class="form-control"
                type="text"
                autocorrect="yes"
                autocapitalize="word"
                spellcheck="false"
                placeholder="Your name (optional)"
              />
              <errors
                class="error"
                v-if="errors.name"
                :errors="errors.name"
              />
              <v-ons-input
                name="email"
                v-model="form.email"
                required
                autocomplete="email"
                class="form-control"
                type="email"
                placeholder="Email (optional)"
              />
              <errors
                class="error"
                v-if="errors.email"
                :errors="errors.email"
              />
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
  name: 'Signup',
  components: {
    PasswordInput: ()=>import('@/components/PasswordInput'),
    Errors: ()=>import('@/components/FormErrors'),
  },
  props: {},
  data() {
    return {
      errors: {},
      registering: false,
      form: {
        email: null,
        password: null,
      }
    }
  },
  computed: {},
  watch: {},
  created() {
    if (this.$store.getters.isAuthenticated) {
      this.$router.replace('/accounts')
    }
  },
  mounted() {},
  methods: {
    async doRegister($evt){
      try {
        $evt.preventDefault()
        $evt.stopPropagation()
      } catch(e) {
        console.warn(e)
      }
      this.registering = true
      try {
        const newUser = await this.$store.dispatch('registerUser',this.form)
        const response = await this.$store.dispatch('getOauthToken',this.form)

        this.$ons.notification.toast("New User created. You may now log in.", { timeout: 4000 })
        this.$router.replace('/accounts')
        this.registering = false
      } catch(error) {
        console.error(error)
        if (error.status == 400) {
          const data = error.data
          if (data.errors) {
            this.errors = data.errors
            this.$ons.notification.toast(data.message, { timeout: 5000 })
          } else {
            this.$ons.notification.toast(error.message, { timeout: 5000 })
          }
        }
        this.registering = false
      }
    },
    doCancel() {
      this.$router.go(-1)
    },
  },
}
</script>

<style lang="scss">
  .sign-up {
    .form-control {
      width: 100%;
      margin-bottom:0.5rem;
    }
    .fine-print {
      font-size:9px;
      margin-bottom:1.5rem;
    }


    &.page--material {

      .form-control {
        margin-bottom:1rem;
      }
    }
  }
</style>
