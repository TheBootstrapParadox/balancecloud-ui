<template>
  <div class="page__content accounts">
    <loader v-if="!ready"  />
    <v-ons-list v-if="ready && accountsList.length > 0">
      <v-ons-list-item
        v-for="account in accountsList"
        :key="account.id"
        :class="[account.balance.amount < 0 ? 'withdrawal' : 'deposit']"
        tappable
        modifier="chevron"
        @click="doOpenAccount(account)"
      >
        <div class="left" @click="doOpenAccountSettings($event, account)">
          <i class="fa fa-cog" />
        </div>
        <div class="center">
          <span class="list-item__title">{{ account.name }}</span>
          <span class="list-item__subtitle">
            <span v-if="account.accountType">
              Type: {{ account.accountType.name }}
              <br/>
            </span>
            <span :class="shouldBeRed(account) ? 'red' : 'black'">
              Balance: {{ account.balance.amount | toCurrency }}
            </span>
          </span>
        </div>
        <!-- <div class="right" @click="doOpenAccount(account)"></div> -->
      </v-ons-list-item>
    </v-ons-list>
    <v-ons-card v-else-if="ready && accountsList.length == 0">
      <div class="title">
        No Accounts Yet
      </div>
      <div class="content">
        Why don't you begin by creating an account?
      </div>
    </v-ons-card>
<!--
    <v-ons-card v-else>
      <div class="title">
        Something may have gone wrong
      </div>

      <div class="content">
        You should be looking at your accounts right now.
      </div>
    </v-ons-card>
-->
    <v-ons-fab
      data-action="new-account"
      :position="'bottom right'"
      @click="doCreateAccount"
    >
      <v-ons-icon icon="md-plus" />
    </v-ons-fab>
  </div>
</template>

<script>
export default {
  name: 'Accounts',
  components: {
    Loader:()=>import('@/views/Loader')
  },
  data() {
    return {
      ready: false,
      fabVisible: true,
      accountsList: [],
    }
  },
  watch: {
    '$store.getters.keyEvents': {
      deep: true,
      handler(keyEvent) {
        this.doKeyAction(keyEvent[0])
      }
    }
  },
  created() {
    // Show Banner
    if (this.$store.getters.isCordova) {
      console.log('showing ad mob banner')
      this.$store.dispatch('showBanner')
    }
  },
  mounted() {
    this.getAccounts()
    .then(() => {
      this.$nextTick(() => {
        this.ready = true
      })
    })
  },
  beforeDestroy() {
    this.doUpEventListeners(false)
    // Hide Banner
    if (this.$store.getters.isCordova) {
      this.$store.dispatch('hideBanner')
    }
  },
  methods: {
    async getAccounts() {
      const accounts = await this.$store.dispatch('getAccounts')
      this.accountsList = accounts
    },

    shouldBeRed(account) {
      if (account.accountType.name == 'Credit') {
        return false
      } else {
        return account.balance.amount < 0
      }
    },

    doCreateAccount(account) {
      this.$router.push(`/accounts/detail/`)
    },

    doOpenAccountSettings($event, account) {
      $event.preventDefault()
      $event.stopPropagation()
      this.$router.push(`/accounts/detail/${account.id}`)
    },

    doOpenAccount(account){
      this.$router.push(`/accounts/${account.id}`)
    },

    doKeyAction({key,code,shiftKey,altKey,ctrlKey,metaKey}) {
      // process.env.NODE_ENV == 'development' && console.log(this,key.toLowerCase(),code)
      switch (key.toLowerCase()) {
        case 'n':
          if (shiftKey)
            this.doCreateAccount()
          break;
      }
    }
  },
}
</script>

<style lang="scss">
  .accounts {
    .black {
      color: #000;
    }
    .red {
      color: #f00;
    }
  }
</style>
