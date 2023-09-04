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
    <template #control="{ id, floatingLabel }">
      <money
        v-show="floatingLabel"
        :id="id"
        v-model.number="inputValue"
        class="q-field__input"
        v-bind="moneyFormat"
      />
    </template>
  </q-field>
</template>

<script lang="ts">
import { Money3Component } from 'v-money3';
import { defineComponent } from 'vue';

export default defineComponent({
  name: 'InputCurrency',
  components: {
    Money: Money3Component
  },
  props: {
    modelValue: {
      type: Number,
      required: true
    },
    disabled: Boolean,
    placeholder: {
      type: String,
      default: null
    },
    type: {
      type: String,
      default: 'text'
    },
    moneyFormat: {
      type: Object,
      default: () => ({
        decimal: '.',
        thousands: ',',
        precision: 2,
        masked: true
      })
    }
  },
  emits: ['update:modelValue', 'negative-pressed'],
  data() {
    return {
      inputValue: this.modelValue
    };
  },
  computed: {
    currency() {
      return this.$store.getters.settings.currency;
    }
  },
  watch: {
    modelValue(value) {
      this.inputValue = value;
    },
    inputValue(value) {
      if (value < 0) {
        this.$emit('negative-pressed');
      }
      this.$emit('update:modelValue', value);
    }
  }
});
</script>

<style lang="scss">
</style>
