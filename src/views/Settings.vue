<template>
  <div class="page__content settings">
    <v-ons-list>
      <v-ons-list-item>
        <h2>Settings</h2>
      </v-ons-list-item>
      <v-ons-list-item>
        <p>Settings will appear here once they are functional.</p>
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
      <!-- <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="75%">
            <label :for="`input-currency`">Currency</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              float
              class="form-item"
              :input-id="`input-name`"
              placeholder="Transaction name"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item> -->
    </v-ons-list>

  </div>
</template>

<script>
import api from '@/api'

export default {
  name: 'Settings',
  components: {},
  props: {},
  data() {
    return {
      settings: { 
        currency: window.currencySymbol,
      },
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
  },
  methods: {
    async fetchSettings() {
      try {
        const settings = await this.$store.dispatch('fetchSettings', true)
        this.settings = settings
      } catch(error) {
        console.error(error);
      }
    }
  },
}
</script>

<style lang="scss">
  .settings {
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