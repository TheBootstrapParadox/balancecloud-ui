<template>
  <v-ons-page tabindex="-1" @keyup="doKeyAction">
    <v-ons-toolbar>
      <div class="left">
        <v-ons-toolbar-button
          v-if="toolbar.backButtonIsVisible"
          icon="fa-angle-left, material: fa-arrow-left"
          @click="$router.go(-1)"
        />
        <v-ons-toolbar-button
          icon="fa-navicon"
          @click="$emit('toggle-nav')"
        />
      </div>
      <div class="center">
        {{ title }}
      </div>
      <div class="right">
        <v-ons-toolbar-button
          v-for="button in toolbar.actions"
          :key="button.name"
          :data-button-type="button.dataButtonType"
          :icon="button.icon"
          @click="button.clickHandler"
        />
      </div>
    </v-ons-toolbar>
    <transition>
      <router-view />
    </transition>
  </v-ons-page>
</template>

<script>
import { mapState } from 'vuex'
export default {
  name: 'PageView',
  computed: {
    ...mapState(['toolbar','app']),
    title() {
      if (process.env.NODE_ENV == 'development') {
        return `DEV:${this.toolbar.title}`
      } else {
        return this.toolbar.title
      }
    }
  },
  mounted() {

  },
  methods: {
    doKeyAction($event) {
      const key = $event.key
      const code = $event.code
      const shiftKey = $event.shiftKey
      if (key) {
        switch (key.toLowerCase()) {
          case 'escape':
          if (shiftKey) {
            this.$emit('toggle-nav')
          } else {
            this.$store.dispatch('addKeyEvent',$event)
          }
          break;
          case 'backspace':
          if (shiftKey) {
            this.$router.back()
          } else {
            this.$store.dispatch('addKeyEvent',$event)
          }
          default:
          this.$store.dispatch('addKeyEvent',$event)
        }
      } else {
        console.warn('doKeyAction triggered without an actual keypress')
      }
    }
  }
}
</script>

<style lang="scss">
</style>
