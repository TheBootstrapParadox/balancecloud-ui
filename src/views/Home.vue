<template>
  <v-ons-page>
    <v-ons-toolbar>
      <div class="center">Title</div>
    </v-ons-toolbar>

    <router-view />

    <v-ons-fab
      :modifier="'mini'"
      :position="'bottom right'"
      :visible="fabVisible"
    >
      <v-ons-icon icon="md-plus"></v-ons-icon>
    </v-ons-fab>
  </v-ons-page>
</template>

<script>
export default {
  name: 'Home',
  components: {},
  props: {},
  data() {
    return {
      fabVisible: true
    }
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {
    console.log(process.env)
  },
  methods: {},
}
</script>

<style lang="scss">
</style>
