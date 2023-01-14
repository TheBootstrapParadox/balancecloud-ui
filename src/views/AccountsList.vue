<template>
  <q-page class="accounts">

    <q-list v-if="ready && accountsList.length" bordered separator dense>
      <q-item
        v-for="account in accountsList"
        :key="account.id"
        v-ripple
        style="height: 80px"
        :class="[account.balance.amount < 0 ? 'withdrawal' : 'deposit']"
        clickable
        @click="doOpenAccount(account)"
      >
        <q-item-section avatar @click.prevent.stop="doOpenAccountSettings(account)">
          <q-icon name="settings" />
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-body1">
            {{ account.name }}
          </q-item-label>
          <q-item-label caption>
            <span v-if="account.accountType">
              {{ account.accountType.name }}<br />
            </span>
            Available Balance:
            <span :class="shouldBeRed(account, account.balance.amount) ? 'red' : 'black'">
              {{ account.balance.amount | toCurrency }}
            </span>
            <template v-if="shouldShowFuture(account.balance)">
              <br />
              Future Balance:
              <span :class="shouldBeRed(account, account.balance.futureAmount) ? 'red' : 'black'">
                {{ account.balance.futureAmount | toCurrency }}
              </span>
            </template>
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-list>
    <q-card v-else-if="ready && accountsList.length == 0">
      <div class="title">
        No Accounts Yet
      </div>
      <div class="content">
        Why don't you begin by creating an account?
      </div>
    </q-card>
    <q-list v-else separator dense>
      <q-item v-for="item in [0,1,2,3]" :key="item">
        <q-item-section avatar>
          <q-icon name="settings" />
        </q-item-section>
        <q-item-section>
          <q-item-label>
            <q-skeleton type="text" />
          </q-item-label>
          <q-item-label caption>
            <span>
              <q-skeleton type="text" />
            </span>
            <span>
              <q-skeleton type="text" />
            </span>
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-list>

<!--
    <q-carousel
      v-model="currentSlide"
      transition-prev="slide-right"
      transition-next="slide-left"
      control-color="primary"
      animated
      swipeable
      arrows
      navigation
      padding
      height="180px"
    >
      <q-carousel-slide
        v-for="account in accountsList"
        :key="account.id"
        :name="account.id"
      >
        <q-card
        >
          <q-card-section horizontal>
            <q-btn
              flat
              icon="settings"
              @click.stop="doOpenAccountSettings(account)"
            />
          </q-card-section>
          <q-card-section horizontal>
            <div class="text-subtitle">{{ account.name }}</div>
            <div class="text-subtitle2">{{ account.accountType.name }}</div>
            <div :class="shouldBeRed(account, account.balance.amount) ? 'red' : 'black'">
              Available Balance: {{ account.balance.amount | toCurrency }}
            </div>
          </q-card-section>
        </q-card>
      </q-carousel-slide>
    </q-carousel>
-->
    <q-page-sticky position="bottom-right" :offset="[18, 18]">
      <q-btn
        fab icon="add" color="primary"
        data-action="new-account"
        @click="doCreateAccount"
      />
    </q-page-sticky>

  </q-page>
</template>

<script>
export default {
  name: 'AccountsList',
  data() {
    return {
      ready: false,
      fabVisible: true,
      accountsList: [],
      currentSlide: null
    };
  },
  watch: {
    '$store.getters.keyEvents': {
      deep: true,
      handler(keyEvent) {
        this.doKeyAction(keyEvent[0]);
      }
    }
  },
  mounted() {
    if (window.history.length > 3) this.showBanner(true);
    this.$nextTick(() => {
      this.$store.dispatch('calculateAppHeaderHeight');
    });
    this.getAccounts()
      .then(() => {
        this.$nextTick(() => {
          this.ready = true;
        });
      });
  },
  beforeDestroy() {
    // Hide Banner
    if (this.$store.getters.isCordova) {
      try {
        this.$store.dispatch('hideBanner');
      } catch (error) {
        console.error(error);
      }
    }
  },
  methods: {
    showBanner(force = false) {
      if (force || this.bannerTimer + (1000 * 60) < new Date()) {
        if (this.$q.platform.is.cordova) {
          this.$store.dispatch('showBanner');
        }
        this.bannerTimer = new Date();
      }
    },

    async getAccounts() {
      const accounts = await this.$store.dispatch('getAccounts');
      this.accountsList = accounts;
      this.currentSlide = accounts[0].id;
    },

    shouldShowFuture(balance) {
      return balance.amount !== balance.futureAmount;
    },

    shouldBeRed(account, amount) {
      if (account.accountType.name === 'Credit') {
        return false;
      }
      return amount < 0;
    },

    doCreateAccount() {
      this.$router.push('/app/accounts/detail/');
    },

    doOpenAccountSettings(account) {
      this.$router.push(`/app/accounts/detail/${account.id}`);
    },

    doOpenAccount(account) {
      this.$router.push(`/app/accounts/${account.id}`);
    },

    doKeyAction({ key, shiftKey }) {
      switch (key.toLowerCase()) {
        case 'n':
          if (shiftKey) this.doCreateAccount();
          break;
        default: break;
      }
    }
  }
};
</script>

<style lang="scss">
  .accounts {
    .black {
      color: var(--balance-positive);
    }
    .red {
      color: var(--balance-negative);
    }
  }
</style>
