<template>
  <div class="page__content settings">
    <v-ons-list>
      <v-ons-list-item>
        <h2>Settings</h2>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="75%">
            <label :for="`input-currency`">Currency</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-select
              v-model="settings.currency"
              float
              class="form-item text-right"
              maxlength="1"
              :input-id="`input-currency`"
            >
              <option v-for="symbol in currencySymbolList" :key="symbol">
                {{ symbol }}
              </option>
            </v-ons-select>
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col>
            <h2>Show thanks?</h2>
            <p>Making this app is a lot of work, and buying the developer a coffee would go a long way. Unfortunately, with COVID, we can't exactly meet up for coffee, so you can do the next best thing and watch an ad. (Also, let's see how fast this joke will get old.) As a bonus, I'll disable the little ads at the bottom of the screen for a week.</p>
            <v-ons-button
              modifier="primary"
              class="form-control"
              @click="doShowVideoAd"
            >
              Watch an Ad
            </v-ons-button>
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <template v-if="isDev">
        <v-ons-list-item v-if="$store.getters.isCordova">
          <v-ons-row vertical-align="center">
            <v-ons-col width="100%">
              {{
                $ons.platform.isAndroid()
                  ? "Android Advertising ID"
                  : "Apple IDFA"
              }}
            </v-ons-col>
          </v-ons-row>
          <v-ons-row vertical-align="center">
            <v-ons-col width="100%">
              <template v-if="advertisingId">
                {{ advertisingId }}
              </template>
              <template v-else-if="$ons.platform.isAndroid()">
                You may have ads personalization disabled, so BalanceCloud will be unable to get your advertising ID.
              </template>
              <template v-else>
                You may have "Limit ad tracking" enabled, so BalanceCloud will be unable to get your IDFA.
              </template>
            </v-ons-col>
          </v-ons-row>
        </v-ons-list-item>
        <v-ons-list-item v-else>
          We are in development mode, but Cordova is not active in this platform.
        </v-ons-list-item>
      </template>
    </v-ons-list>
    <v-ons-modal :visible="doingLoad">
      <p style="text-align: center">
        <loader />
      </p>
    </v-ons-modal>
  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Settings',
  components: {
    Loader:()=>import('@/views/Loader'),
  },
  props: {},
  data() {
    return {
      doingLoad: false,
      settings: {
        currency: window.currencySymbol,
      },
      advertisingId: null,
      currencySymbolList: [
        '$',
        '£',
        'ƒ',
        'R$',
        '¥',
        '₱',
        '€',
      ]
    }
  },
  computed: {
    isDev() {
      return process.env.NODE_ENV == "development"
    },
    isCordova() {
      return typeof cordova != 'undefined'
    }
  },
  watch: {
    'settings.currency': {
      deep: true,
      handler(value) {
        this.$store.dispatch('saveSetting', {
          key: 'currency', value
        })
      }
    }
  },
  mounted() {
    this.fetchSettings()
    this.fetchAdvertisingId()
  },
  methods: {
    async fetchSettings() {
      try {
        const settings = await this.$store.dispatch('fetchSettings', true)
        this.settings = settings
      } catch(error) {
        console.error(error);
      }
    },
    async fetchAdvertisingId() {
      if (this.$store.getters.isCordova) {
        console.log(`Fetching IDFA or Android Advertising information`)
        const data = await cordova.plugins.idfa.getInfo()
        console.log(data)
        if (!data.limitAdTracking) {
          this.advertisingId = data.idfa || data.aaid
        }
      }
    },
    doShowVideoAd() {
      this.doingLoad = true
      this.$store.dispatch('prepareReward', { autoShow: true })
      .then((response) => {
        this.doingLoad = false
      })
      .catch((error) => {
        this.doingLoad = false
        throw error
      })
    }
  }
}
</script>

<style lang="scss">
  .settings {
    .loader {
      margin:auto;
      min-height:100%;
      text-align:center;
    }

    .form-item {
      width: 100%;

      &.text-right {

        .select-input {
          text-align: right;
        }
      }
    }
  }
</style>
