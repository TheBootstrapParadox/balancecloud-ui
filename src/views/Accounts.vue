<template>
  <div class="accounts">
    <v-ons-list v-if="accountsList.length > 0">
      <v-ons-list-item v-for="account in accountsList" :key="account.id" tappable modifier="chevron">
        <div class="left">{{ account.name }}</div>
        <div class="right">{{ account.balance.amount | toCurrency }}</div>

      </v-ons-list-item>
    </v-ons-list>
    <v-ons-card v-else>
      <div class="title">No Accounts Yet</div>
      <div class="content">Why don't you begin by creating an account?</div>
    </v-ons-card>

    <v-ons-fab
      :modifier="'mini'"
      :position="'bottom right'"
      :visible="fabVisible"
    >
      <v-ons-icon icon="md-plus"></v-ons-icon>
    </v-ons-fab>
  </div>
</template>

<script>
export default {
  name: 'Accounts',
  components: {},
  props: {},
  data() {
    return {
      fabVisible: true,
      accountsList: [],
    }
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {
    this.getAccounts()
  },
  methods: {
    async getAccounts() {
      console.log('getting accounts')
      const accounts = await this.$store.dispatch('getAccounts')
      this.accountsList = accounts
    },
  },
}
</script>

<style lang="scss">
</style>
