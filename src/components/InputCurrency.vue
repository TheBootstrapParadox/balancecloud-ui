<template>
  <q-field
    v-model="inputValue"
    :prefix="currency"
    mask="###.##"
    fill-mask="0"
    :label="placeholder"
    :readonly="disabled"
    :type="type"
    reverse-fill-mask
  >
    <!-- eslint-disable-next-line vue/no-template-shadow -->
    <template #control="{ id, floatingLabel, value, emitValue }">
      <money
        v-show="floatingLabel"
        :id="id"
        class="q-field__input"
        :value="value"
        v-bind="moneyFormat"
        @input="emitValue"
      />
    </template>
  </q-field>
</template>

<script>
import { Money } from 'v-money';

export default {
  name: 'InputCurrency',
  components: {
    Money,
  },
  props: {
    value: {
      type: Number,
      required: true,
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
    moneyFormat: {
      type: Object,
      default: () => ({
        decimal: '.',
        thousands: ',',
        prefix: '$ ',
        suffix: ' #',
        precision: 2,
        masked: true,
      }),
    },
  },
  data() {
    return {
      inputValue: this.value,
    };
  },
  computed: {
    currency() {
      return this.$store.getters.settings.currency;
    },
  },
  watch: {
    inputValue(value) {
      this.$emit('input', Number(value));
    },
  },
};
</script>

<style lang="scss">
</style>
