<template>
  <v-ons-splitter>
    <v-ons-splitter-side
      swipeable
      collapse
      style="box-shadow:0 0 3px rgba(0,0,0,0.2)"
      class="navigation"
      side="left"
      :width="navWidth"
      :open.sync="navStateOpen"
    >
      <navigation
        @navigate="handleNavAction"
      />
    </v-ons-splitter-side>
    <v-ons-splitter-content>
      <page-view
        @toggle-nav="handleNavStateChange"
      />
    </v-ons-splitter-content>
  </v-ons-splitter>
</template>

<script>
  export default {
    name: 'MainLayout',
    components: {
      Navigation: () => import('@/views/Layout/Navigation'),
      PageView: () => import('@/views/Layout/PageView')
    },
    props: {},
    data() {
      return {
        navWidth: this.isTablet ? '40%' : '70%',
        navStateOpen: false,
      }
    },
    computed: {
      isTablet() {
        return this.$ons.platform.isAndroidTablet() || this.$ons.platform.isIPad()
      }
    },
    created() {
      console.log('MainLayout created')
    },
    methods: {
      handleNavAction(target) {
        this.$router.push(target)
        this.navStateOpen = false
      },
      handleNavStateChange() {
        this.navStateOpen = !this.navStateOpen
      },
    }
  }
</script>
