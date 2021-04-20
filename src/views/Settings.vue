<template>
  <div class="page__content settings">
    <v-ons-list>
      <v-ons-list-item>
        <h2>Settings</h2>
      </v-ons-list-item>
      <v-ons-list-item
        v-for="(setting,idx) in settings"
        :key="idx">
        <template v-if="setting.component == 'SwitchInput'">
          <label :for="setting.labelFor" class="center" v-html="setting.title" />
          <div class="right">
            <component
              :is="setting.component"
              float
              class="form-item text-right"
              v-bind="setting"
              :input-id="setting.labelFor"
              @input="doUpdateSetting(setting,$event)"
              />
          </div>
        </template>
        <template v-else-if="setting.labelWidth !== '100%'">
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
        <v-ons-list-item v-if="appVersionNumber">
          <div class="center">
            <v-ons-row vertical-align="center">
              <v-ons-col :width="'50%'">
                <label :for="'app-version'">
                  App Version
                </label>
              </v-ons-col>
              <v-ons-col>
                <div style="text-align:right;">
                  {{ appVersionNumber }}
                  <template v-if="appVersionCode">
                    ({{ appVersionCode }})
                  </template>
                </div>
              </v-ons-col>
            </v-ons-row>
          </div>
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
    Loader:()=>import('@/components/Loader'),
    SelectInput:()=>import('@/components/SelectInput'),
    SwitchInput:()=>import('@/components/SwitchInput'),
    TextInput:()=>import('@/components/TextInput'),
  },
  props: {},
  data() {
    return {
      isReadyForThanks: false,
      settings: [],
      doingLoad: false,
      advertisingId: null,
      appVersionNumber: null,
      appVersionCode: null,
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
    futureList() {
      return [
        {
          label: "Yes",
          value: true,
        },
        {
          label: "No",
          value: false
        }
      ]
    },
    accountsList() {
      this.$store.getters.accounts
      return [
        {
          label: "none",
          value: null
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
    this.getAppVersions()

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
            title: "Currency",
            labelFor: 'input-currency',
            labelWidth: "90%",
            component: "SelectInput",
            saveDispatch: 'saveSetting',
            key: 'currency',
            value: window.currencySymbol,
            options: this.currencySymbolList
          },
          {
            title: "Default Account",
            labelFor: "default-account",
            labelWidth: "100%",
            component: "SelectInput",
            saveDispatch: 'saveSetting',
            key: "defaultAccount",
            value: this.$store.getters.settings.defaultAccount || null,
            options: this.accountsList,
          },
          {
            title: "Show Future Balance",
            labalFor: "show-future-balance",
            component: "SwitchInput",
            saveDispatch: "saveSetting",
            key: "showFuture",
            value: this.$store.getters.settings.showFuture || false,
            options: this.futureList,
          },
      ]
    },
    async getAppVersions() {
      if (this.isCordova) {
        this.appVersionNumber = await cordova.getAppVersion.getVersionNumber()
        this.appVersionCode = await cordova.getAppVersion.getVersionCode()
      } else {
        this.appVersionNumber = "Web"
      }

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
      if (this.isCordova) {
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
      if (this.isCordova && !this.$store.getters.rewardExpired) {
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
    async doSaveSettings() {
      this.doingLoad = true
      for (let i = this.settings.length -1; i >= 0; i--) {
        let setting = this.settings[i]
        await this.$store.dispatch(setting.saveDispatch, {
          key: setting.key,
          value: setting.value
        })
      }
      // await this.settings.forEach(async setting => {
      // })
      this.doingLoad = false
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
