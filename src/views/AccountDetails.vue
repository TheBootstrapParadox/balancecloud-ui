<template>
  <q-page class="account" padding>
    <q-form
      v-if="ready"
      class="q-gutter-md"
      @submit.prevent="doSaveAccount"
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

      <input-currency
        v-model="account.startingBalance"
        placeholder="Starting Balance"
      />

      <template v-if="$q.screen.gt.sm">
      <div class="row">
        <div class="col-4"></div>
        <div class="col-8 text-right">
          <q-btn-group
            unelevated
            class="q-mb-lg q-mx-md"
          >
            <q-btn
              outline
              ripple
              icon="close"
              label="cancel"
              @click="$router.go(-1)"
            />
            <q-btn
              ripple
              color="primary"
              icon="done"
              :label="`Save ${(existingAccount) ? 'New Account' : 'Account'}`"
              @click="doSaveAccount"
            />
          </q-btn-group>
        </div>
      </div>
    </template>
    <q-btn
      v-if="existingAccount"
      flat
      color="negative"
      class="full-width q-mt-lg"
      icon="delete"
      label="Delete Account"
      @click="doDeleteAccount"
    />
    </q-form>
  </q-page>
</template>

<script>
import api from 'src/api';

export default {
  name: 'BcAccount',
  components: {
    InputCurrency: () => import('src/components/InputCurrency'),
    InputSelect: () => import('src/components/InputSelect'),
    InputText: () => import('src/components/InputText'),
  },
  data() {
    return {
      ready: false,
      account: {},
      accountTypes: [],
    };
  },
  computed: {
    autocapitalizeSetting() {
      return this.$q.platform.is.android ? 'words' : 'on';
    },
    existingAccount() {
      return Boolean(this.account?.id);
    },
  },
  created() {
    // Show Banner
    if (this.$q.platform.is.cordova) {
      this.$store.dispatch('showBanner');
    }
  },
  async mounted() {
    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType: 'toolbar-save-button',
        clickHandler: this.doSaveAccount,
      },
      end: true,
    });

    await this.getAccountDetails();
    this.getAccountTypes();
    this.ready = true;
  },
  beforeDestroy() {
    // Hide Banner
    if (this.$store.getters.isCordova) {
      this.$store.dispatch('hideBanner');
    }
  },
  destroyed() {
    this.$store.dispatch('removeToolbarActionButton', 'Add');
  },
  methods: {
    async getAccountDetails() {
      if (this.$route.params.accountId) {
        const response = await api.get(`/accounts/${this.$route.params.accountId}`);
        this.account = response.data;
      } else {
        this.account = {
          id: 0,
          name: null,
          accountTypeId: 1,
        };
      }
    },

    async getAccountTypes() {
      this.accountTypes = (await api.get('/accounttypes')).data;
    },

    doDeleteAccount() {
      this.doingNetworkActivity = true;
      this.$messages.confirm('This cannot be undone.')
        .then((confirmDelete) => {
          if (confirmDelete) {
            api.delete(`/accounts/${this.account.id}`)
              .then(() => {
                this.$nextTick(() => {
                  this.$store.dispatch('getAccounts', true);
                  this.$router.go(-1);
                  this.doingNetworkActivity = false;
                });
              })
              .catch((error) => {
                this.$messages.apiError(error);
                this.doingNetworkActivity = false;
              });
          } else {
            this.doingNetworkActivity = false;
          }
        });
    },

    async doSaveAccount($evt) {
      if ($evt && 'preventDefault' in $evt) {
        $evt.preventDefault();
      }
      let response;
      const account = { ...this.account };

      try {
        if (this.account.id) {
          response = await api.put(`/accounts/${this.account.id}`, account);
        } else {
          response = await api.post('/accounts', account);
        }
        if (response.status >= 200 && response.status < 299) {
          await this.$store.dispatch('getAccounts', true);
          this.$router.go(-1);
        }
      } catch (e) {
        console.error(e);
        this.$messages.apiError(e);
      }
    },
  },
};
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
