<template>
  <router-view
    v-if="ready"
    id="balance-app"
  />
  <div
    v-else
    class="loader"
  >
    <grid-loader />
  </div>
</template>

<script>
import Storage from '@/utils/storage'
export default {
  name: 'App',
  components: {},
  props: {},
  data() {
    return {
      ready: false
    }
  },
  computed: {},
  watch: {},
  created() {
    if (process.env.NODE_ENV === 'development') window.$ons = this.$ons
    // https://vue-spinners.saeris.io/
    this.$store.dispatch('initialize')
    if (typeof cordova == 'undefined') {
      this.ready = true
    } else {
      this.$ons.ready(() => {
        this.ready = true
      })
    }

    if (Storage.has('balanceSettings') && Storage.has('balanceTransactions')) {
    }
  },
  mounted() {},
  methods: {},
};
</script>

<style lang="scss">
@import '@/styles/balance.scss';
</style>
