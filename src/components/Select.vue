<template>
  <v-ons-select
    v-model="dataValue"
    float
    class="form-item text-right"
    maxlength="1"
    :input-id="`input-currency`"
  >
    <option v-for="item in options" :key="item">
      {{ item }}
    </option>
  </v-ons-select>
</template>

<script>

export default {
  name: "Select",
  components: {},
  props: {
    value: [String,Number],
    options: Array
  },
  data() {
    return {
      dataValue: this.value
    }
  },
  computed: {},
  watch: {
    dataValue(value) {
      this.$emit('input',value)
    }
  }
}
</script>

<style lang="scss">
</style>
