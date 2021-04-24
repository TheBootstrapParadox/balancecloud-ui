<template>
  <q-field
    :prefix="currency"
    mask="###.##"
    fill-mask="0"
    :label="placeholder"
    v-model="inputValue"
    :readonly="disabled"
    :type="type"

    reverse-fill-mask
  >
    <template v-slot:control="{id, floatingLabel, value, emitValue }">
      <money :id="id" class="q-field__input" :value="value" @input="emitValue" v-bind="moneyFormat" v-show="floatingLabel" />
    </template>
  </q-field>
</template>

<script>
import {Money} from 'v-money'

export default {
  name: 'InputCurrency',
  components: {
    Money
  },
  props: {
    value: Number,
    disabled: Boolean,
    placeholder: String,
    type: {
      type: String,
      default: "text"
    },
    moneyFormat: {
      decimal: '.',
      thousands: ',',
      prefix: '$ ',
      suffix: ' #',
      precision: 2,
      masked: true
    }
  },
  data() {
    return {
      inputValue: this.value
    }
  },
  watch: {
    inputValue(value) {
      this.$emit('input',Number(value))
    }
  },
  computed: {
    currency() {
      return this.$store.getters.settings.currency
    }
  }
}
</script>

<style lang="scss">
</style>
