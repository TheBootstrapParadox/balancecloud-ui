<template>
  <q-select
    v-if="!useInput"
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
  <q-select
    v-else
    ref="qSelect"
    v-model="dataValue"
    emit-value
    use-input
    map-options
    :label="placeholder"
    :options="options"
    :option-label="optionLabel"
    :option-value="optionValue"
    :readonly="disabled"
    v-bind="$attrs"
    new-value-mode="add"
    @filter="doFilterInput"
    @keyup.enter="doUseInput"
  />
</template>

<script>

export default {
  name: 'InputSelect',
  props: {
    useInput: Boolean,
    disabled: {
      type: Boolean,
      default: false,
    },
    placeholder: {
      type: String,
      default: null,
    },
    value: {
      type: [String, Number],
      default: null,
    },
    options: {
      type: Array,
      required: true,
    },
    optionValue: {
      type: String,
      default: undefined,
    },
    optionLabel: {
      type: String,
      default: undefined,
    },
  },
  data() {
    return {
      dataValue: this.value,
    };
  },
  watch: {
    dataValue(value) {
      this.$emit('input', this.getValue(value));
    },
  },
  methods: {
    getLabel(item) {
      return item && typeof item === 'object' && 'label' in item ? item.label : item;
    },
    getValue(item) {
      return item && typeof item === 'object' && 'value' in item ? item.value : item;
    },

    doUseInput() {
      if (this.$q.platform.is.ios) {
        return;
      }

      const { inputValue } = this.$refs.qSelect;
      this.$refs.qSelect.hidePopup();
      this.$emit('input', inputValue);
      this.$refs.qSelect.updateInputValue(inputValue, false);
    },

    doAddValue(val, done) {
      this.$emit('new-value', { val, done });
    },

    async doFilterInput(val, update, abort) {
      this.$emit('filter', { val, update, abort });
    },
  },
};
</script>

<style lang="scss">
</style>
