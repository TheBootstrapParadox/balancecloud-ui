<template>
  <q-select
    v-model="dataValue"
    maxlength="1"
    emit-value
    map-options
    :label="placeholder"
    :options="options"
    :option-label="optionLabel"
    :option-value="optionValue"
    :readonly="disabled"
    v-bind="$attrs"
  />
</template>

<script>

export default {
  name: "InputSelect",
  props: {
    disabled: {
      type: Boolean,
      default: false
      },
    placeholder: String,
    value: [String,Number],
    options: Array,
    optionValue: String,
    optionLabel: String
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
