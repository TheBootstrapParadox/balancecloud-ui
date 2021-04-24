<template>
  <q-page class="account" padding>
    <q-form
      v-if="ready"
      @submit="doSaveAccount"
      class="q-gutter-md"
    >
      <input-text
        v-model="account.name"
        type="text"
        :autocapitalize="autocapitalizeSetting"
        spellcheck="true"
        placeholder="Account name"
      />

      <input-select
        v-model="account.accountTypeId"
        placeholder="Account Type"
        :options="accountTypes"
        option-value="id"
        option-label="name"
      />
    </q-form>
  </q-page>
</template>

<script>
import api from 'src/api'

export default {
  name: 'Account',
  components: {
    InputSelect: () => import('src/components/InputSelect'),
    InputText: () => import('src/components/InputText')
  },
  data() {
    return {
      ready: false,
      account: {},
      accountTypes: [],
    }
  },
  computed: {
    autocapitalizeSetting() {
      return this.$q.platform.is.android ? 'words' : 'on';
    }
  },
  created() {
    console.log(this.$q.platform)
    // Show Banner
    if (this.$q.platform.is.cordova) {
      console.log('showing ad mob banner')
      this.$store.dispatch('showBanner')
    }
  },
  async mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType:'toolbar-save-button',
        clickHandler: this.doSaveAccount
      },
      end: true
    })

    await this.getAccountDetails()
    this.getAccountTypes()
    this.ready = true
  },
  beforeDestroy() {
    // Hide Banner
    if (this.$store.getters.isCordova) {
      this.$store.dispatch('hideBanner')
    }
  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'Add')
  },
  methods: {
    async getAccountDetails() {
      if (this.$route.params.accountId) {
        const response = await api.get(`/accounts/${this.$route.params.accountId}`)
        this.account = response.data
      } else {
        this.account = {
          id: 0,
          name: null,
          accountTypeId: 1,
        }
      }
    },

    async getAccountTypes() {
      this.accountTypes = (await api.get('/accounttypes')).data
    },

    async doSaveAccount($evt) {
      if ($evt) {
        if ($evt.hasOwnProperty('preventDefault')) {
          $evt.preventDefault()
        }
      }
      var response
      const account = Object.assign({}, this.account)

      try {
        if (this.account.id) {
          response = await api.put(`/accounts/${this.account.id}`, account)
        } else {
          response = await api.post(`/accounts`, account)
        }
        if (response.status >=200 && response.status < 299) {
          await this.$store.dispatch('getAccounts', true)
          this.$router.go(-1)
        }
      } catch (e) {
        console.error(e)
        this.$messages.apiError(e)
      }
    }
  }
}
</script>

<style lang="scss">
  .account {
    .loader {
      margin:auto;
      min-height:100%;
      text-align:center;
    }

    .form-item {
      width: 100%;
    }
  }
</style>
