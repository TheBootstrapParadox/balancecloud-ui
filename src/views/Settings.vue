<template>
  <div class="page__content settings">
    <v-ons-list>
      <v-ons-list-item>
        <h2>Settings</h2>
      </v-ons-list-item>
      <v-ons-list-item>
        <p>Settings will appear here once they are functional.</p>
      </v-ons-list-item>
      <!-- <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Name</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="transaction.name"
              float
              class="form-item"
              :input-id="`input-name`"
              placeholder="Transaction name"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-amount`">Amount</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="transaction.amount"
              v-currency="{currency: 'USD', local: 'en'}"
              float
              class="form-item"
              type="number"
              pattern="\d*"
              :input-id="`input-amount`"
              :placeholder="`Amount of ${transaction.type}`"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <v-ons-row vertical-align="center">
          <v-ons-col width="25%">
            <label :for="`input-name`">Date</label>
          </v-ons-col>
          <v-ons-col>
            <v-ons-input
              v-model="transaction.transactionDate"
              float
              class="form-item"
              type="datetime"
              :input-id="`input-name`"
              placeholder="Date of transaction"
            />
          </v-ons-col>
        </v-ons-row>
      </v-ons-list-item>
      <v-ons-list-item>
        <label
          class="center"
          :for="`switch-deposit`"
        >Deposit?</label>
        <div class="right">
          <v-ons-switch
            v-model="transactionTypeDeposit"
            :input-id="`switch-deposit`"
          />
        </div>
      </v-ons-list-item>
      <v-ons-list-item>
        <label
          class="center"
          :for="`switch-cleared`"
        >Cleared?</label>
        <div class="right">
          <v-ons-switch
            v-model="transaction.cleared"
            :input-id="`switch-cleared`"
          />
        </div>
      </v-ons-list-item>
      <v-ons-list-item>
        <div class="center">
          <span class="list-item__title">
            Notes
          </span>
          <span class="list-item__subtitle">
            <textarea
              v-model="transaction.notes.note"
              class="form-item textarea"
              rows="6"
            />
          </span>
        </div>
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
      settings: null,
    }
  },
  computed: {},
  watch: {},
  created() {},
  async mounted() {
    this.settings = (await api.get(`/settings`)).data
    console.log(this.settings)
  },
  methods: {},
}
</script>

<style lang="scss">
</style>
