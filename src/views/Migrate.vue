<template>
  <v-ons-page class="login">
    <v-ons-row
      vertical-align="center"
      style="height:50%;"
    >
      <v-ons-col
        vertical-align="center"
        width="50px"
      />
      <v-ons-col
        vertical-align="center"
        style="text-align: center;"
      >
        <div style="margin-bottom: 10px;">
          <h2>So it looks like you're upgrading from version 1!</h2>
        </div>
        <div style="margin-bottom: 10px;">
          Instructions
        </div>
      </v-ons-col>
      <v-ons-col
        vertical-align="center"
        width="50px"
      />
    </v-ons-row>
    <v-ons-row
      vertical-align="bottom"
      style="height:40%;"
    >
    </v-ons-row>
    <v-ons-row
      vertical-align="bottom"
      style="height:10%;"
    />
  </v-ons-page>
</template>

<script>
export default {
  name: 'Migrate',
  components: {},
  props: {},
  data() {
    return {}
  },
  computed: {},
  watch: {},
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
</style>