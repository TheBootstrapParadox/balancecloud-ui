<!-- eslint-disable max-len -->
<template>
  <q-page class="reward-ad">
    <q-card v-if="!isCordova && !isDev">
      <q-card-section>
          This section is only for mobile app users.
      </q-card-section>
    </q-card>

    <q-list v-else>
      <q-item v-if="isReadyForThanks && rewardExpired">
        <q-item-section>
          <q-card>
            <q-card-section>
              <span class="text-h5">Show thanks?</span>
            </q-card-section>

            <q-card-section>
              <p>
                Making this app is a lot of work, and buying the developer a coffee would go a long way.
                But unless you live in the same time zone, we can't exactly just meet up for coffee, so you can do the next best thing and watch an ad.
                As a bonus, we'll disable the little ads at the bottom of the screen for a day.
              </p>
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

      <q-item v-else-if="rewardExpired && !isDev">
        <q-item-section>
          <q-item-label :lines="1" class="text-body1">
            <q-skeleton type="text" />
          </q-item-label>
          <q-item-label caption>
            <q-skeleton type="text" />
          </q-item-label>
        </q-item-section>
      </q-item>

      <q-item v-else-if="isDev">
        Hey. What's up.
      </q-item>

      <q-item v-if="!rewardExpired">
        <q-item-section>
          Ad-Free until: {{ toLocaleDate(rewardExpiry) }}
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
                You may have ads personalization disabled,
                so BalanceCloud will be unable to get your advertising ID.
              </template>
              <template v-else>
                You may have "Limit ad tracking" enabled,
                so BalanceCloud will be unable to get your IDFA.
              </template>
            </div>
          </div>
        </q-item-section>
      </q-item>

      <q-item>
        <q-item-section>
          Would you like the option to stop seeing ads permanently?
          <q-btn
            icon="chat"
            class="full-width q-mt-lg"
            label="Let the developers know!"
            @click="$router.push('/app/contact')"
          />
        </q-item-section>
      </q-item>

    </q-list>
  </q-page>
</template>

<script>
import api from 'src/api';
import { mapGetters } from 'vuex';
import { toLocaleDate } from 'src/utils/filters';

export default {
  name: 'RewardAd',
  data() {
    return {
      isReadyForThanks: false,
      advertisingId: null
    };
  },
  computed: {
    ...mapGetters(['rewardExpiry', 'rewardExpired']),
    isDev() {
      return process.env.NODE_ENV === 'development';
    },
    isCordova() {
      return this.$q.platform.is.cordova;
    }
  },
  mounted() {
    document.addEventListener('admob.ad.load', this.doMarkAdLoaded);
    document.addEventListener('admob.ad.loadfail', this.doMarkAdFailed);
    document.addEventListener('admob.ad.dismiss', this.doMarkAdClosed);
    document.addEventListener('admob.ad.impression', this.doMarkAdCompleted);
    document.addEventListener('admob.ad.reward', this.doMarkAdRewarded);
    this.fetchAdvertisingId();
    this.prepareVideoAd();
  },
  beforeUnmount() {
    document.removeEventListener('admob.ad.load', this.doMarkAdLoaded);
    document.removeEventListener('admob.ad.loadfail', this.doMarkAdFailed);
    document.removeEventListener('admob.ad.dismiss', this.doMarkAdClosed);
    document.removeEventListener('admob.ad.impression', this.doMarkAdCompleted);
    document.removeEventListener('admob.ad.reward', this.doMarkAdRewarded);
  },
  methods: {
    toLocaleDate,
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
    }
  }
};
</script>
