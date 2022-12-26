<template>
  <q-toggle
    v-model="inputValue"
    :disable="disabled"
    left-label
  />
</template>

<script>
export default {
  name: 'InputSwitch',
  components: {},
  props: {
    value: Boolean,
    disabled: Boolean,
    placeholder: {
      type: String,
      default: null,
    },
  },
  data() {
    return {
      inputValue: this.value,
    };
  },
  computed: {},
  watch: {
    inputValue(value) {
      this.$emit('input', value);
    },
  },
  created() {},
  mounted() {},
  methods: {},
};
</script>

<style lang="scss">
</style>
