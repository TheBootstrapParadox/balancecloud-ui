<template>
  <q-layout>
    <q-bar v-if="$q.platform.is.electron" class="q-electron-drag bg-white color-primary">
      <q-btn flat icon="close" @click="$q.electron.remote.BrowserWindow.getFocusedWindow().close()" />
    </q-bar>
    <q-page-container>
      <q-page padding class="sign-up">
        <div class="row"
          style="height:50%;"
        >
          <div class="col-1" />
          <div class="col-10"
            style="text-align: center;"
          >
            <div style="margin-bottom: 10px; margin-top: 40px;">
              <h2 class="q-my-md">BalanceCloud</h2>
            </div>
            <div style="margin-bottom: 10px;">
              Sign Up
            </div>
            <form novalidate @submit="doRegister">
              <div class="row" :loading="registering">
                <div class="col">
                  <q-input
                    name="username"
                    dense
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
                  <input-password
                    name="password"
                    dense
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
                </div>
              </div>
              <div class="row">
                <div class="col">
                  <p class="fine-print">
                    <!--
                      By registering for this early bird app, you agree to basic privacy information.
                    -->
                  </p>
                  <input type="submit" style="display: none;" />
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
                    The following fields are optional.
                    Filling them in does allow BalanceCloud to contact you if the need arises, but
                    your personal information is kept private.
                  </p>
                  <q-input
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
                  <q-input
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
                </div>
              </div>
            </form>
          </div>
          <div class="col-1" />
        </div>
        <div class="row balance-footer">
          <div class="col">
            <div style="font-size:0.875rem; text-align: center;">
              Need help?<br />
              <router-link to="contact">
                Tap here to contact us
              </router-link>
            </div>
          </div>
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script>
export default {
  name: 'Signup',
  components: {
    InputPassword: ()=>import('src/components/InputPassword'),
    Errors: ()=>import('src/components/FormErrors'),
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
        // console.warn(e)
      }
      this.registering = true
      try {
        const newUser = await this.$store.dispatch('registerUser',this.form)
        const response = await this.$store.dispatch('getOauthToken',this.form)

        this.$messages.show("New User created. You may now log in.", { timeout: 4000 })
        this.$router.replace('/accounts')
        this.registering = false
      } catch(error) {
        console.error(error)
        if (error.status == 400) {
          const data = error.data
          if (data.errors) {
            this.errors = data.errors
            this.$messages.warn(data.message)
          } else {
            this.$messages.warn(error.message)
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
      margin-bottom:0.5rem;
    }
    .fine-print {
      font-size:9px;
      margin-bottom:1.5rem;
    }

.balance-footer {
      width: 100%;
      position: absolute;
      bottom: 2rem;
    }
  }
</style>
