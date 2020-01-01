<template>
  <v-ons-page>
    <v-ons-toolbar>
      <div class="left">
        <v-ons-toolbar-button
          v-if="toolbar.backButtonIsVisible"
          icon="fa-angle-left, material: fa-arrow-left"
          @click="$router.go(-1)"
        ></v-ons-toolbar-button>
        <v-ons-toolbar-button icon="fa-navicon" @click="$emit('toggle-nav')"></v-ons-toolbar-button>
      </div>
      <div class="center">{{ toolbar.title }}</div>
      <div class="right">
        <v-ons-toolbar-button v-for="button in toolbar.actions"
          :key="button.name"
          :data-button-type="button.dataButtonType"
          :icon="button.icon"
          @click="button.clickHandler"
        />
      </div>
    </v-ons-toolbar>

    <div class="content"><router-view /></div>
  </v-ons-page>
</template>

<script>
import { mapState } from 'vuex'
export default {
  name: 'Home',
  components: {},
  props: {},
  data() {
    return {
      fabVisible: true
    }
  },
  computed: {
    ...mapState(['toolbar'])
  },
  watch: {},
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
</style>
