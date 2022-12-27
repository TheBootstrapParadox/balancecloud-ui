<template>
  <q-input
    v-model="inputValue"
    :label="placeholder"
    v-bind="$attrs"
    :readonly="disabled"
    :type="type"
    />
</template>

<script>
export default {
  name: 'InputText',
  props: {
    value: {
      type: String,
      default: null,
    },
    disabled: Boolean,
    placeholder: {
      type: String,
      default: null,
    },
    type: {
      type: String,
      default: 'text',
    },
  },
  data() {
    return {
      inputValue: this.value,
    };
  },
  watch: {
    inputValue(value) {
      this.$emit('input', value);
    },
  },
};
</script>

<style lang="scss">
</style>
