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
      <v-ons-list-item v-if="isCordova">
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
          <v-ons-row v-if="!isCordova" vertical-align="center">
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
    <div
      style="position:absolute;bottom:0;width:100%;text-align:center;"
    >
    <iframe
      :src="randomAd.src"
      :width="randomAd.width"
      :height="randomAd.height"
      style="border:none;"
    />
    </div>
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
      amazonAds: [
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=9&l=ez&f=ifr&linkID=8f542e64702ba1629b2a32d054644557&t=pk00m-20&tracking_id=pk00m-20`, width: 180, height: 150 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=12&l=ur1&category=electronics&banner=1RJ5QAT5B55ECPXSXB82&f=ifr&linkID=de42eea3bc4499b60caa35f1545a2382&t=pk00m-20&tracking_id=pk00m-20`, width: 300, height: 250 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=20&l=ur1&category=amzn_firetv_eg_101618&banner=1YVHFTHHDFST94C9KH82&f=ifr&linkID=4037c4d49e34890290862fc09f750a2d&t=pk00m-20&tracking_id=pk00m-20`, width: 120, height: 90 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=0V1TG92SYTY20FW7GM02&f=ifr&linkID=3e99e39458fa96a6a3e42c8190b3efb5&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=17KVA9TSD4WV2P07X682&f=ifr&linkID=125db293a56f194c69773fca7afe995a&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=0M6394MDCJ0DV1T7WQ02&f=ifr&linkID=3156f5d611fd3b07c74336d4349c2fc0&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=1KTP28YDW3BG7SBGDYG2&f=ifr&linkID=e895b9aad86dc81c11c03f967b3fd8e8&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=10E95CQ9RDATRV4NRE82&f=ifr&linkID=4d8c260d9f4d927f15b7e2fb793e85a2&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=1CAQY32P8TK26T4QVJR2&f=ifr&linkID=93f697df44f74c0ebda4ccf8365c8a04&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=1AHP84ND79721WSWKA02&f=ifr&linkID=74090dd1ff5b9592aa7c758d79bc3a1f&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
        { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=20&l=ur1&category=prime_up&banner=0E3H51BVG1YNFRBCTCR2&f=ifr&linkID=8810fe65cd971271a220f2b7bd1f8577&t=pk00m-20&tracking_id=pk00m-20`, width: 120, height: 90 },
      ],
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
    },
    randomAd() {
      return this.amazonAds[Math.floor(Math.random() * this.amazonAds.length)];
    },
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
      console.log('doing a load')
      this.doingLoad = true
      console.log('preparing an award')
      this.$store.dispatch('prepareReward', { autoShow: true })
      .then((response) => {
        console.log('the award should be shown')
        this.doingLoad = false
      })
      .catch((error) => {
        console.log('the award could not be shown')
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
