<template>
  <div class="page__content settings">
    <v-ons-list>
      <v-ons-list-item>
        <h2>Settings</h2>
      </v-ons-list-item>
      <v-ons-list-item
        v-for="(setting,idx) in settings"
        :key="idx">
        <template v-if="setting.labelWidth !== '100%'">
          <v-ons-row vertical-align="center">
            <v-ons-col :width="setting.labelWidth">
              <label :for="setting.labelFor" v-html="setting.title" />
            </v-ons-col>
            <v-ons-col>
              <component
                :is="setting.component"
                float
                class="form-item text-right"
                v-bind="setting"
                :input-id="setting.labelFor"
                @input="doUpdateSetting(setting,$event)"
                />
            </v-ons-col>
          </v-ons-row>
        </template>
        <template v-else>
          <v-ons-row>
            <v-ons-col :width="setting.labelWidth">
              <label :for="setting.labelFor" class="small-label" v-html="setting.title" />
            </v-ons-col>
          </v-ons-row>
          <v-ons-row>
            <v-ons-col>
              <component
                :is="setting.component"
                float
                class="form-item text-right"
                v-bind="setting"
                :input-id="setting.labelFor"
                @input="doUpdateSetting(setting,$event)"
                />
            </v-ons-col>
          </v-ons-row>
        </template>
      </v-ons-list-item>
      <v-ons-list-item v-if="isCordova && isReadyForThanks">
        <v-ons-row vertical-align="center">
          <v-ons-col>
            <h2>Show thanks?</h2>
            <!--
            <p>
              Making this app is a lot of work, and buying the developer a coffee would go a long way.
              Unfortunately, with COVID, we can't exactly meet up for coffee, so you can do the next best thing and watch an ad.
              (Also, let's see how fast this joke will get old.)
              As a bonus, I'll disable the little ads at the bottom of the screen for a week.
            </p>
            -->
            <p>
              Once the developer of the reward video plugin provides the requisite server-side verification, you will be
              able to watch a special video ad to turn off Ads for a week. For now, pressing the button just send anonymous thanks my way.
            </p>
            <v-ons-button
              modifier="primary"
              class="form-control"
              @click="doShowVideoAd"
            >
              View Ad for Ad-Free Week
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
          <v-ons-row v-if="isCordova" vertical-align="center">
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
<!--
    <div
      v-if="!isCordova"
      style="position:absolute;bottom:0;width:100%;text-align:center;"
      >
      <iframe
        v-if="randomAd.src"
        :src="randomAd.src"
        :width="randomAd.width"
        :height="randomAd.height"
        style="border:none;"
      />
      <span v-if="randomAd.html" v-html="randomAd.html" />
      <div style="font-size:0.75rem;">
        Ad
      </div>
    </div>
-->
  </div>
</template>

<script>
import api from '@/api'
import Storage from '@/utils/storage'
import { mapGetters } from 'vuex'

export default {
  name: 'Settings',
  components: {
    Loader:()=>import('@/views/Loader'),
    TextInput:()=>import('@/components/TextInput'),
    Select:()=>import('@/components/Select')
  },
  props: {},
  data() {
    return {
      isReadyForThanks: false,
      settings: [],
      // amazonAds: [
      //   { html: `<a href="https://www.amazon.com/gp/product/B082XYGR2C/ref=as_li_ss_il?pf_rd_r=5P9ZK122CGQ6XKHAQ838&pf_rd_p=5ae2c7f8-e0c6-4f35-9071-dc3240e894a8&linkCode=li2&tag=pk00m-20&linkId=5bfbb513acbebde5f3d85c201b51a977&language=en_US" target="_blank"><img border="0" src="//ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B082XYGR2C&Format=_SL160_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=pk00m-20&language=en_US" ></a><img src="https://ir-na.amazon-adsystem.com/e/ir?t=pk00m-20&language=en_US&l=li2&o=1&a=B082XYGR2C" width="1" height="1" border="0" alt="" style="border:none !important; margin:0px !important;" />` },
      //   { html: `<a href="https://www.amazon.com/Samsung-Factory-Unlocked-Storage-Compatible/dp/B08DHPBD4H/ref=as_li_ss_il?dchild=1&keywords=galaxy%2Bs21&qid=1609990686&sr=8-4&th=1&linkCode=li2&tag=pk00m-20&linkId=45467fefb15ea93aa247c108f59f9387&language=en_US" target="_blank"><img border="0" src="//ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B08DHPBD4H&Format=_SL160_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=pk00m-20&language=en_US" ></a><img src="https://ir-na.amazon-adsystem.com/e/ir?t=pk00m-20&language=en_US&l=li2&o=1&a=B08DHPBD4H" width="1" height="1" border="0" alt="" style="border:none !important; margin:0px !important;" />` },
      //   { html: `<a href="https://www.amazon.com/gp/product/B087Q6R7R8/ref=as_li_ss_il?ie=UTF8&psc=1&linkCode=li2&tag=pk00m-20&linkId=46046d1af79ebf8c72b9de1966000fc0&language=en_US" target="_blank"><img border="0" src="//ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B087Q6R7R8&Format=_SL160_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=pk00m-20&language=en_US" ></a><img src="https://ir-na.amazon-adsystem.com/e/ir?t=pk00m-20&language=en_US&l=li2&o=1&a=B087Q6R7R8" width="1" height="1" border="0" alt="" style="border:none !important; margin:0px !important;" />` },
      //   { html: `<a href="https://www.amazon.com/gp/product/B089CX2D5F/ref=as_li_ss_il?ie=UTF8&psc=1&linkCode=li2&tag=pk00m-20&linkId=8de14e36e17f0f96f09cf7e6d02d0667&language=en_US" target="_blank"><img border="0" src="//ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B089CX2D5F&Format=_SL160_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=pk00m-20&language=en_US" ></a><img src="https://ir-na.amazon-adsystem.com/e/ir?t=pk00m-20&language=en_US&l=li2&o=1&a=B089CX2D5F" width="1" height="1" border="0" alt="" style="border:none !important; margin:0px !important;" />` },
      //   { html: `<a href="https://www.amazon.com/gp/product/B07ZZVX1F2/ref=as_li_ss_il?ie=UTF8&psc=1&linkCode=li2&tag=pk00m-20&linkId=607930735ccb9f1312734a1373c3d9a5&language=en_US" target="_blank"><img border="0" src="//ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B07ZZVX1F2&Format=_SL160_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=pk00m-20&language=en_US" ></a><img src="https://ir-na.amazon-adsystem.com/e/ir?t=pk00m-20&language=en_US&l=li2&o=1&a=B07ZZVX1F2" width="1" height="1" border="0" alt="" style="border:none !important; margin:0px !important;" />` },
      //   { html: `<a href="https://www.amazon.com/dp/B07RN9SJ4L/ref=as_li_ss_il?aaxitk=UV9UVHiHXzBkREho-cyUjg&pd_rd_w=KyUBX&pf_rd_p=85731050-2c79-4526-9287-564e75a22ef0&pf_rd_r=N9H1AZKP3N68TFSFRRKM&pd_rd_r=5c644fd0-4757-46ab-99ea-8fc535088eec&pd_rd_wg=3cZS9&me=ATVPDKIKX0DER&ref=dacx_dp_1640340830401_8674283110801&linkCode=li2&tag=pk00m-20&linkId=99c2611dac09dea22c320e81ae80aa10&language=en_US" target="_blank"><img border="0" src="//ws-na.amazon-adsystem.com/widgets/q?_encoding=UTF8&ASIN=B07RN9SJ4L&Format=_SL160_&ID=AsinImage&MarketPlace=US&ServiceVersion=20070822&WS=1&tag=pk00m-20&language=en_US" ></a><img src="https://ir-na.amazon-adsystem.com/e/ir?t=pk00m-20&language=en_US&l=li2&o=1&a=B07RN9SJ4L" width="1" height="1" border="0" alt="" style="border:none !important; margin:0px !important;" />` },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=9&l=ez&f=ifr&linkID=8f542e64702ba1629b2a32d054644557&t=pk00m-20&tracking_id=pk00m-20`, width: 180, height: 150 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=12&l=ur1&category=electronics&banner=1RJ5QAT5B55ECPXSXB82&f=ifr&linkID=de42eea3bc4499b60caa35f1545a2382&t=pk00m-20&tracking_id=pk00m-20`, width: 300, height: 250 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=20&l=ur1&category=amzn_firetv_eg_101618&banner=1YVHFTHHDFST94C9KH82&f=ifr&linkID=4037c4d49e34890290862fc09f750a2d&t=pk00m-20&tracking_id=pk00m-20`, width: 120, height: 90 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=0V1TG92SYTY20FW7GM02&f=ifr&linkID=3e99e39458fa96a6a3e42c8190b3efb5&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=17KVA9TSD4WV2P07X682&f=ifr&linkID=125db293a56f194c69773fca7afe995a&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=0M6394MDCJ0DV1T7WQ02&f=ifr&linkID=3156f5d611fd3b07c74336d4349c2fc0&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=1KTP28YDW3BG7SBGDYG2&f=ifr&linkID=e895b9aad86dc81c11c03f967b3fd8e8&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=10E95CQ9RDATRV4NRE82&f=ifr&linkID=4d8c260d9f4d927f15b7e2fb793e85a2&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=1CAQY32P8TK26T4QVJR2&f=ifr&linkID=93f697df44f74c0ebda4ccf8365c8a04&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=42&l=ur1&category=software&banner=1AHP84ND79721WSWKA02&f=ifr&linkID=74090dd1ff5b9592aa7c758d79bc3a1f&t=pk00m-20&tracking_id=pk00m-20`, width: 234, height: 60 },
      //   { src: `//rcm-na.amazon-adsystem.com/e/cm?o=1&p=20&l=ur1&category=prime_up&banner=0E3H51BVG1YNFRBCTCR2&f=ifr&linkID=8810fe65cd971271a220f2b7bd1f8577&t=pk00m-20&tracking_id=pk00m-20`, width: 120, height: 90 },
      // ],
      doingLoad: false,
      advertisingId: null
    }
  },
  computed: {
    ...mapGetters(['currentUser']),
    isDev() {
      return process.env.NODE_ENV == "development"
    },
    isCordova() {
      return typeof cordova != 'undefined'
    },
    currencySymbolList() {
      return [
        '$',
        '£',
        'ƒ',
        'R$',
        '¥',
        '₱',
        '€',
      ]
    },
    accountsList() {
      this.$store.getters.accounts
      return [
        {
          label: "none",
          value: ""
        },
        ...this.$store.getters.accounts.map(account => {
          return {
            label: account.name,
            value: account.id,
          }
        })
      ]
    },
    // randomAd() {
    //   return this.amazonAds[Math.floor(Math.random() * this.amazonAds.length)];
    // },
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
  created() {
    this.buildSettingsView()
  },
  mounted() {
    document.addEventListener('admob.reward_video.load', this.doMarkAdLoaded)
    document.addEventListener('admob.reward_video.load_fail', this.doMarkAdFailed)
    document.addEventListener('admob.reward_video.close', this.doMarkAdClosed)
    document.addEventListener('admob.reward_video.complete', this.doMarkAdCompleted)
    document.addEventListener('admob.reward_video.reward', this.doMarkAdRewarded)

    this.fetchSettings()
    this.fetchAdvertisingId()
    this.prepareVideoAd()

    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'fa-check',
        dataButtonType:'toolbar-save-button',
        clickHandler: this.doSaveSettings
      },
      end: true
    })
  },
  beforeDestroy() {
    document.removeEventListener('admob.reward_video.load', this.doMarkAdLoaded)
    document.removeEventListener('admob.reward_video.load_fail', this.doMarkAdFailed)
    document.removeEventListener('admob.reward_video.close', this.doMarkAdClosed)
    document.removeEventListener('admob.reward_video.complete', this.doMarkAdCompleted)
    document.removeEventListener('admob.reward_video.reward', this.doMarkAdRewarded)

    this.$store.dispatch('removeToolbarActionButton', 'Add')
  },
  methods: {
    buildSettingsView() {
      this.settings = [
          {
            title: "Username (not editable)",
            labelFor: "input-username",
            labelWidth: "100%",
            component: "TextInput",
            type: "text",
            saveDispatch: 'saveUserValue',
            key: 'username',
            value: this.$store.getters.currentUser.username,
            disabled: true,
          },
          {
            title: "Name",
            labelFor: "input-name",
            labelWidth: "100%",
            component: "TextInput",
            type: "text",
            saveDispatch: 'saveUserValue',
            key: 'name',
            value: this.$store.getters.currentUser.name,
            disabled: false,
          },
          {
            title: "Email",
            labelFor: "input-email",
            labelWidth: "100%",
            component: "TextInput",
            type: "email",
            saveDispatch: 'saveUserValue',
            key: 'email',
            value: this.$store.getters.currentUser.email,
            disabled: false,
          },
          {
            title: "Default Account",
            labelFor: "default-account",
            labelWidth: "100%",
            component: "Select",
            saveDispatch: 'saveSetting',
            key: "defaultAccount",
            value: this.$store.getters.settings.defaultAccount || "",
            options: this.accountsList,
          },
          {
            title: "Currency",
            labelFor: 'input-currency',
            labelWidth: "90%",
            component: "Select",
            saveDispatch: 'saveSetting',
            key: 'currency',
            value: window.currencySymbol,
            options: this.currencySymbolList
          }
      ]
    },
    async fetchSettings() {
      try {
        const settings = await this.$store.dispatch('fetchSettings', true)
        this.settings.filter(({ saveDispatch }) => saveDispatch == 'saveSetting')
      } catch(error) {
        console.error(error);
      }
    },
    async fetchAdvertisingId() {
      if (this.$store.getters.isCordova) {
        console.log(`Fetching IDFA or Android Advertising information`)
        const data = await cordova.plugins.idfa.getInfo()
        console.log(data.limitAdTracking)
        if (!data.limitAdTracking) {
          this.advertisingId = data.idfa || data.aaid
          console.log(this.advertisingId)
        }
      }
    },
    prepareVideoAd() {
      if (this.isCordova) {
        console.log('preparing a reward')
        this.$store.dispatch('prepareReward', { autoShow: false, force: true })
        .then((response) => {
          console.log(response)

        })
        .catch((error) => {
          console.error(error)
        })
      }
    },
    doMarkAdLoaded() {
      this.isReadyForThanks = true
    },
    doMarkAdFailed() {
      this.isReadyForThanks = false
    },
    doMarkAdClosed() {
      console.log('this one was closed')
      this.prepareVideoAd()
    },
    doMarkAdCompleted() {
      console.log('this one was completed')
      this.prepareVideoAd()
    },
    doMarkAdRewarded() {
      api.postReward({
        triggered: "manually"
      }).then(doHandlePostRewardResponse)
    },
    doShowVideoAd() {
      this.$store.dispatch('showReward')
    },
    doUpdateSetting(setting,value) {
      // console.log(setting,value)
      setting.value = value
    },
    doSaveSettings() {
      this.settings.forEach(setting => {
        console.log(setting, setting.saveDispatch)
        this.$store.dispatch(setting.saveDispatch, {
          key: setting.key,
          value: setting.value
        })
      })
    },
    doHandlePostRewardResponse(response) {
      const data = response.data
      if (data.title && data.message) {
        this.$ons.notification.alert(data)
        .then(() => {
          this.$store.dispatch('fetchSettings')
        });
      }
      if (data.reward) {
        this.$store.dispatch('setReward', data.reward)
      }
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

    .small-label {
      font-size: 0.875rem;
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
