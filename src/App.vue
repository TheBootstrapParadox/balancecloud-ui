<template>
    <router-view />
</template>

<script>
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
    this.$store.dispatch('initialize')
  },
  mounted() {},
  methods: {},
};
</script>

<style lang="scss">
</style>
