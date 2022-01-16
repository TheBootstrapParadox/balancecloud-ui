<template>
  <q-page class="settings" :style-fn="stylePage">
    <q-scroll-area :style="`height:${pageHeight}px;`">
      <q-list>
        <q-item
          v-for="(setting,idx) in settings"
          :key="idx"
        >
          <template v-if="setting.component == 'InputSwitch'">
            <q-item-section>
              <q-item-label>
                {{ setting.title }}
              </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle
                v-model="setting.value"
                :disable="setting.disabled"
                />
            </q-item-section>
          </template>
          <template v-else>
            <q-item-section>
              <component
                :is="setting.component"
                v-bind="setting"
                :placeholder="setting.title"
                @input="doUpdateSetting(setting,$event)"
              />
            </q-item-section>
          </template>
        </q-item>
        <template v-if="isDev">
          <q-item v-if="isCordova">
            <q-item-section>
              <div class="row" vertical-align="center">
                <div class="col" width="100%">
                  {{
                    $q.platform.is.android
                      ? "Android Advertising ID"
                      : "Apple IDFA"
                  }}
                </div>
              </div>
              <div class="row" v-if="isCordova" vertical-align="center">
                <div class="col" width="100%">
                  <template v-if="advertisingId">
                    {{ advertisingId }}
                  </template>
                  <template v-else-if="$q.platform.is.android">
                    You may have ads personalization disabled, so BalanceCloud will be unable to get your advertising ID.
                  </template>
                  <template v-else>
                    You may have "Limit ad tracking" enabled, so BalanceCloud will be unable to get your IDFA.
                  </template>
                </div>
              </div>
            </q-item-section>
          </q-item>
          <q-item v-else>
            <q-item-section>
              We are in development mode, but Cordova is not active in this platform.
            </q-item-section>
          </q-item>
        </template>
        <q-item v-if="appVersionNumber">
          <q-item-section>
            <q-item-label>
              App Version
            </q-item-label>
          </q-item-section>
          <q-item-section>
            <q-item-label>
              {{ appVersionNumber }}
              <template v-if="appVersionCode">
                ({{ appVersionCode }})
              </template>
            </q-item-label>
          </q-item-section>
        </q-item>
        <q-item v-if="isCordova && isReadyForThanks">
          <q-item-section>
            <q-card>
              <q-card-section>
                <span class="text-h4">Show thanks?</span>
              </q-card-section>
                
              <q-card-section>
                <p>
                  Making this app is a lot of work, and buying the developer a coffee would go a long way.
                  But unless you live in the same time, we can't exactly just meet up for coffee, so you can do the next best thing and watch an ad.
                  As a bonus, I'll disable the little ads at the bottom of the screen for a day.
                </p>
              
                <!-- <p>
                  Once the developer of the reward video plugin provides the requisite server-side verification, you will be
                  able to watch a special video ad to turn off Ads for a day. For now, pressing the button just send anonymous thanks my way.
                </p> -->
              </q-card-section>
              <q-card-actions>
                <q-btn
                  modifier="primary"
                  class="form-control"
                  @click="doShowVideoAd"
                >
                  View Ad for Ad-Free Week
                </q-btn>
              </q-card-actions>
            </q-card>
          </q-item-section>
        </q-item>
      </q-list>
    </q-scroll-area>
  </q-page>
</template>

<script>
import api from 'src/api'
import stylePage from "src/utils/stylepage"
import { mapGetters } from 'vuex'

export default {
  name: 'Settings',
  mixins: [ stylePage ],
  components: {
    InputSelect:()=>import('src/components/InputSelect'),
    InputSwitch:()=>import('src/components/InputSwitch'),
    InputText:()=>import('src/components/InputText'),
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
      return this.$q.platform.is.cordova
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
    document.addEventListener('admob.rewarded.load', this.doMarkAdLoaded)
    document.addEventListener('admob.rewarded.loadfail', this.doMarkAdFailed)
    document.addEventListener('admob.rewarded.dismiss', this.doMarkAdClosed)
    document.addEventListener('admob.rewarded.impression', this.doMarkAdCompleted)
    document.addEventListener('admob.rewarded.reward', this.doMarkAdRewarded)

    this.fetchSettings()
    this.fetchAdvertisingId()
    this.prepareVideoAd()
    this.getAppVersions()

    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType:'toolbar-save-button',
        clickHandler: this.doSaveSettings
      },
      end: true
    })
  },
  beforeDestroy() {
    document.removeEventListener('admob.rewarded.load', this.doMarkAdLoaded)
    document.removeEventListener('admob.rewarded.loadfail', this.doMarkAdFailed)
    document.removeEventListener('admob.rewarded.dismiss', this.doMarkAdClosed)
    document.removeEventListener('admob.rewarded.impression', this.doMarkAdCompleted)
    document.removeEventListener('admob.rewarded.reward', this.doMarkAdRewarded)

    this.$store.dispatch('removeToolbarActionButton', 'Add')
  },
  methods: {
    buildSettingsView() {
      this.settings = [
          {
            title: "Username (not editable)",
            labelFor: "input-username",
            labelWidth: "100%",
            component: "InputText",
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
            component: "InputText",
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
            component: "InputText",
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
            component: "InputSelect",
            saveDispatch: 'saveSetting',
            key: 'currency',
            value: window.currencySymbol,
            options: this.currencySymbolList
          },
          {
            title: "Default Account",
            labelFor: "default-account",
            labelWidth: "100%",
            component: "InputSelect",
            saveDispatch: 'saveSetting',
            key: "defaultAccount",
            value: this.$store.getters.settings.defaultAccount || null,
            options: this.accountsList,
          },
          {
            title: "Show Future Balance",
            labalFor: "show-future-balance",
            component: "InputSwitch",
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
        const data = await this.$store.dispatch('getIdfaOrAaid')
        console.log(data)
        if (!data.trackingLimited) {
          this.advertisingId = data.idfa || data.aaid
          console.log(this.advertisingId)
        } else {
          this.advertisingId = null
        }
      }
    },
    prepareVideoAd() {
      console.log(this.$store.getters.rewardExpired, this.$store.getters.rewardExpiry, this.isCordova)
      if (this.isCordova && this.$store.getters.rewardExpired) {
        console.log('preparing a reward')
        this.$store.dispatch('prepareReward', { autoShow: false, force: true })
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
    doMarkAdRewarded(params) {
      console.log('this one was rewarded', params)
      this.isReadyForThanks = false
      api.postReward({
        triggered: "manually"
      }).then(this.doHandlePostRewardResponse)
    },
    doShowVideoAd() {
      this.$store.dispatch('showReward')
    },
    doUpdateSetting(setting,value) {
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
      this.doingLoad = false
      this.$messages.show('Settings saved.')
    },
    doHandlePostRewardResponse(response) {
      const data = response.data
      if (data.title && data.message) {
        this.$messages.alert(data)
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
