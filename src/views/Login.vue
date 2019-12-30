<template>
  <v-ons-page class="login">
    <v-ons-row vertical-align="center" style="height:50%;">
      <v-ons-col vertical-align="center" width="50px">
      </v-ons-col>
      <v-ons-col vertical-align="center" style="text-align: center;">
        <div style="margin-bottom: 10px;"><h2>Balance My Checkbook</h2></div>
        <div style="margin-bottom: 10px;">Login</div>
        <!-- <form> -->
          <v-ons-row>
            <v-ons-col>
              <v-ons-input class="form-control" type="text" placeholder="Email" v-model="form.email" />
              <v-ons-input class="form-control" type="password" placeholder="Password" v-model="form.password" />
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <v-ons-button modifier="primary" class="form-control">Sign in</v-ons-button>
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <v-ons-button modifier="quiet" class="form-control">Forgot password?</v-ons-button>
            </v-ons-col>
          </v-ons-row>
        <!-- </form> -->
      </v-ons-col>
      <v-ons-col vertical-align="center" width="50px">
      </v-ons-col>
    </v-ons-row>
    <v-ons-row vertical-align="bottom" style="height:40%;">
      <v-ons-col>
        <div style="font-size:0.75rem; text-align: center;">
          No account? Sign up! It's free!
        </div>
      </v-ons-col>
    </v-ons-row>
    <v-ons-row vertical-align="bottom" style="height:10%;">
    </v-ons-row>
  </v-ons-page>
</template>

<script>
export default {
  name: 'Home',
  components: {},
  props: {},
  data() {
    return {
      form: {
        email: null,
        password: null,
      }
    }
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
  .login {
    .form-control {
      width: 100%;
      margin-bottom:0.5rem;
    }
  }
</style>
