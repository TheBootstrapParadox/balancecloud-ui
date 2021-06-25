<template>
  <q-input
    :label="placeholder"
    v-model="inputValue"
    v-bind="$attrs"
    :readonly="disabled"
    :type="type"
    />
</template>

<script>
export default {
  name: 'InputText',
  props: {
    value: String,
    disabled: Boolean,
    placeholder: String,
    type: {
      type: String,
      default: "text"
    }
  },
  data() {
    return {
      inputValue: this.value,
    }
  },
  watch: {
    inputValue(value) {
      this.$emit('input',value)
    }
  }
}
</script>

<style lang="scss">
</style>
