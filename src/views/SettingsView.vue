<!-- eslint-disable max-len -->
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
        <q-item v-if="(isDev || isCordova) && !rewardExpired">
          <q-item-section>
            Ad-Free until: {{ rewardExpiry | toLocaleDate }}
          </q-item-section>
        </q-item>
        <q-item v-if="isDev && isCordova">
          <q-item-section>
            <div class="row" vertical-align="center">
              <div class="col" width="100%">
                DEV: {{
                  $q.platform.is.android
                    ? "Android Advertising ID"
                    : "Apple IDFA"
                }}
              </div>
            </div>
            <div class="row" vertical-align="center">
              <div class="col" width="100%">
                <template v-if="advertisingId">
                  {{ advertisingId }}
                </template>
                <template v-else-if="$q.platform.is.android">
                  You may have ads personalization disabled,so BalanceCloud will be unable to get your advertising ID.
                </template>
                <template v-else>
                  You may have "Limit ad tracking" enabled, so BalanceCloud will be unable to get your IDFA.
                </template>
              </div>
            </div>
          </q-item-section>
        </q-item>
        <q-item v-else-if="!isCordova">
          <q-item-section>
            We are in development mode, but Cordova is not active in this platform.
          </q-item-section>
        </q-item>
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
                  But unless you live in the same time zone, we can't exactly just meet up for coffee, so you can do the next best thing and watch an ad.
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
                  label="View Ad for Ad-Free Week"
                  @click="doShowVideoAd"
                />
              </q-card-actions>
            </q-card>
          </q-item-section>
        </q-item>
        <q-item v-if="isDev || isCordova">
          <q-item-section>
            <q-card>
              <q-card-section>
                <span class="text-h4">Delete your account?</span>
              </q-card-section>

              <q-card-section>
                <p>
                  Time to part ways? That's fine. Not everyone loves BalanceCloud.
                  Deleting your account will remove all data,
                  and you will no longer be able to sync your balance across devices.
                </p>
              </q-card-section>
              <q-card-actions>
                <q-btn
                modifier="danger"
                class="form-control"
                icon="delete"
                label="Delete my account"
                @click="doDeleteAccount"
              />
              </q-card-actions>
            </q-card>
          </q-item-section>
        </q-item>
      </q-list>
    </q-scroll-area>
  </q-page>
</template>

<script>
import api from 'src/api';
import stylePage from 'src/utils/stylepage';
import { mapGetters } from 'vuex';

export default {
  name: 'SettingsView',
  components: {
    InputSelect: () => import('src/components/InputSelect'),
    InputSwitch: () => import('src/components/InputSwitch'),
    InputText: () => import('src/components/InputText')
  },
  mixins: [stylePage],
  props: {},
  data() {
    return {
      isReadyForThanks: false,
      settings: [],
      doingLoad: false,
      advertisingId: null,
      appVersionNumber: null,
      appVersionCode: null
    };
  },
  computed: {
    ...mapGetters(['currentUser', 'rewardExpiry', 'rewardExpired']),
    isDev() {
      return process.env.NODE_ENV === 'development';
    },
    isCordova() {
      return this.$q.platform.is.cordova;
    },
    currencySymbolList() {
      return [
        '$',
        '£',
        'ƒ',
        'R$',
        '¥',
        '₱',
        '€'
      ];
    },
    futureList() {
      return [
        {
          label: 'Yes',
          value: true
        },
        {
          label: 'No',
          value: false
        }
      ];
    },
    accountsList() {
      // eslint-disable-next-line no-unused-expressions
      this.$store.getters.accounts;
      return [
        {
          label: 'none',
          value: null
        },
        ...this.$store.getters.accounts.map((account) => ({
          label: account.name,
          value: account.id
        }))
      ];
    }
    // randomAd() {
    //   return this.amazonAds[Math.floor(Math.random() * this.amazonAds.length)];
    // },
  },
  created() {
    this.buildSettingsView();
  },
  mounted() {
    document.addEventListener('admob.rewarded.load', this.doMarkAdLoaded);
    document.addEventListener('admob.rewarded.loadfail', this.doMarkAdFailed);
    document.addEventListener('admob.rewarded.dismiss', this.doMarkAdClosed);
    document.addEventListener('admob.rewarded.impression', this.doMarkAdCompleted);
    document.addEventListener('admob.rewarded.reward', this.doMarkAdRewarded);

    this.fetchSettings();
    this.fetchAdvertisingId();
    this.prepareVideoAd();
    this.getAppVersions();

    this.$store.dispatch('addToolbarActionButton', {
      button: {
        name: 'Add',
        icon: 'done',
        dataButtonType: 'toolbar-save-button',
        clickHandler: this.doSaveSettings
      },
      end: true
    });
  },
  beforeDestroy() {
    document.removeEventListener('admob.rewarded.load', this.doMarkAdLoaded);
    document.removeEventListener('admob.rewarded.loadfail', this.doMarkAdFailed);
    document.removeEventListener('admob.rewarded.dismiss', this.doMarkAdClosed);
    document.removeEventListener('admob.rewarded.impression', this.doMarkAdCompleted);
    document.removeEventListener('admob.rewarded.reward', this.doMarkAdRewarded);

    this.$store.dispatch('removeToolbarActionButton', 'Add');
  },
  methods: {
    buildSettingsView() {
      this.settings = [
        {
          title: 'Username (not editable)',
          labelFor: 'input-username',
          labelWidth: '100%',
          component: 'InputText',
          type: 'text',
          saveDispatch: 'saveUserValue',
          key: 'username',
          value: this.$store.getters.currentUser.username,
          disabled: true
        },
        {
          title: 'Name',
          labelFor: 'input-name',
          labelWidth: '100%',
          component: 'InputText',
          type: 'text',
          saveDispatch: 'saveUserValue',
          key: 'name',
          value: this.$store.getters.currentUser.name,
          disabled: false
        },
        {
          title: 'Email',
          labelFor: 'input-email',
          labelWidth: '100%',
          component: 'InputText',
          type: 'email',
          saveDispatch: 'saveUserValue',
          key: 'email',
          value: this.$store.getters.currentUser.email,
          disabled: false
        },
        {
          title: 'Currency',
          labelFor: 'input-currency',
          labelWidth: '90%',
          component: 'InputSelect',
          saveDispatch: 'saveSetting',
          key: 'currency',
          value: window.currencySymbol,
          options: this.currencySymbolList
        },
        {
          title: 'Default Account',
          labelFor: 'default-account',
          labelWidth: '100%',
          component: 'InputSelect',
          saveDispatch: 'saveSetting',
          key: 'defaultAccount',
          value: this.$store.getters.settings.defaultAccount || null,
          options: this.accountsList
        },
        {
          title: 'Show Future Balance',
          labalFor: 'show-future-balance',
          component: 'InputSwitch',
          saveDispatch: 'saveSetting',
          key: 'showFuture',
          value: this.$store.getters.settings.showFuture || false,
          options: this.futureList
        }
      ];
    },

    async getAppVersions() {
      if (this.isCordova) {
        this.appVersionNumber = await cordova.getAppVersion.getVersionNumber();
        this.appVersionCode = await cordova.getAppVersion.getVersionCode();
      } else {
        this.appVersionNumber = 'Web';
      }
    },

    async fetchSettings() {
      try {
        await this.$store.dispatch('fetchSettings', true);
        this.settings.filter(({ saveDispatch }) => saveDispatch === 'saveSetting');
      } catch (error) {
        console.error(error);
      }
    },

    async fetchAdvertisingId() {
      if (this.isCordova) {
        console.debug('Fetching IDFA or Android Advertising information');
        try {
          const data = await this.$store.dispatch('getIdfaOrAaid');
          console.debug(data);
          if (!data.trackingLimited) {
            this.advertisingId = data.idfa || data.aaid;
            console.debug(this.advertisingId);
          } else {
            this.advertisingId = null;
          }
        } catch (e) {
          // eslint-disable-next-line no-alert
          alert(e);
        }
      }
    },

    async getMeta() {
      if (!this.$q.platform.is.cordova) {
        return { web: true };
      }
      const versionNumber = await cordova.getAppVersion.getVersionNumber();
      const versionCode = await cordova.getAppVersion.getVersionCode();
      const packageName = await cordova.getAppVersion.getPackageName();
      const app = { packageName, version: { versionNumber, versionCode } };
      return { app, device };
    },
    prepareVideoAd() {
      if (this.isCordova && this.rewardExpired) {
        console.debug('preparing a reward');
        this.$store.dispatch('prepareReward', { autoShow: false, force: true })
          .catch((error) => {
            console.error(error);
          });
      }
    },

    doMarkAdLoaded() {
      this.isReadyForThanks = true;
    },

    doMarkAdFailed() {
      this.isReadyForThanks = false;
    },

    doMarkAdClosed() {
      console.debug('this one was closed');
      this.prepareVideoAd();
    },

    doMarkAdCompleted() {
      console.debug('this one was completed');
      this.prepareVideoAd();
    },

    doMarkAdRewarded(params) {
      console.debug('this one was rewarded', params);
      this.isReadyForThanks = false;
      api.postReward({
        triggered: 'manually'
      }).then(this.doHandlePostRewardResponse);
    },

    doShowVideoAd() {
      this.$store.dispatch('showReward');
    },

    doUpdateSetting(setting, value) {
      // eslint-disable-next-line no-param-reassign
      setting.value = value;
    },

    async doSaveSettings() {
      this.doingLoad = true;
      this.settings.forEach(async (setting) => {
        await this.$store.dispatch(setting.saveDispatch, {
          key: setting.key,
          value: setting.value
        });
      });
      this.doingLoad = false;
      this.$messages.show('Settings saved.');
    },

    doHandlePostRewardResponse(response) {
      const { data } = response;
      if (data.title && data.message) {
        this.$messages.alert(data)
          .then(() => {
            this.$store.dispatch('fetchSettings');
          });
      }
      if (data.reward) {
        this.$store.dispatch('setReward', data.reward);
      }
    },

    doDeleteAccount() {
      this.$messages
        .confirm('Deleting your account cannot be undone.Are you sure you want to?')
        .then(this.doConfirmDelete);
    },

    async doConfirmDelete(shouldDelete) {
      const {
        // id,
        // username,
        // name,
        email
      } = this.currentUser;
      // const contactForm = {
      //   name: name ?? username,
      //   email: email ?? 'info@bspdx.com',
      //   subject: shouldDelete
      //     ? `[${username}] Delete my account`
      //     : `[${username}] Attempted to delete account`,
      //   message: shouldDelete
      //     ? `Please delete my account.\nUsername:${username}\nid: ${id}.`
      //     : 'User changed their mind after hitting the delete button',
      //   meta: await this.getMeta()
      // };

      api.deleteMe()
        .then(() => {
          if (!shouldDelete) return;
          this.doShowDeleteConfirmationMessage(!!email);
        })
        .catch((e) => {
          console.error(e);
          this.$messages.apiError(e);
        });
    },

    doShowDeleteConfirmationMessage(showEmailSentence) {
      let message = 'Your account deletion has been sent and should be complete within 24 hours.';
      if (showEmailSentence) {
        message += ' You will receive email confirmation once your account has been removed.';
      }
      message += ' Do you want to pop over to the Contact Page and tell us why?';
      this.$messages.confirm(message)
        .then((result) => {
          if (result) this.$router.push('/app/contact');
          else this.$router.replace('/');
        });
    }
  }
};
</script>

<style lang="scss">
  .settings {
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
