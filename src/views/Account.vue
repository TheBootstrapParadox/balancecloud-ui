<template>
  <div class="page__content accounts">
    <loader v-if="!ready" />
    <v-ons-list v-if="ready">
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Name</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="account.name"
              type="text"
              :autocapitalize="autocapitalizeSetting"
              spellcheck="true"
              class="form-item"
              :input-id="`input-name`"
              placeholder="Account name"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Type</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-select
              v-model="account.accountTypeId"
              class="form-item"
              :input-id="`input-name`"
              placeholder="Account Type"
            >
              <option
                v-for="item in accountTypes"
                :key="item.id"
                :value="item.id"
              >
                {{ item.name }}
              </option>
            </v-ons-select>
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
    </v-ons-list>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Account',
  components: {
    Loader:()=>import('@/components/Loader')
  },
  props: {},
  data() {
    return {
      ready: false,
      account: {},
      accountTypes: [],
    }
  },
  computed: {
    autocapitalizeSetting() {
      return this.$ons.platform.isAndroid() ? 'words' : 'on';
    }
  },
  created() {
    // Show Banner
    if (this.$store.getters.isCordova) {
      console.log('showing ad mob banner')
      this.$store.dispatch('showBanner')
    }
  },
  async mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'fa-check',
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
  .accounts {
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
