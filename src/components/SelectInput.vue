<template>
  <v-ons-select
    v-model="dataValue"
    float
    class="form-item text-right"
    maxlength="1"
    :input-id="`input-currency`"
  >
    <option v-for="(item,idx) in options" :key="idx" :value="getValue(item)">
      {{ getLabel(item) }}
    </option>
  </v-ons-select>
</template>

<script>

export default {
  name: "SelectInput",
  props: {
    value: [String,Number],
    options: Array
  },
  data() {
    return {
      dataValue: this.value
    }
  },
  watch: {
    dataValue(value) {
      this.$emit('input',this.getValue(value))
    }
  },
  methods: {
    getLabel(item) {
      return item && item.hasOwnProperty('label') ? item.label : item
    },
    getValue(item) {
      return item && item.hasOwnProperty('value') ? item.value : item
    },
  }
}
</script>

<style lang="scss">
</style>
