<template>
  <v-ons-input
    v-model="inputValue"
    :disabled="disabled"
    :type="type"
    />
</template>

<script>
export default {
  name: 'TextInput',
  components: {},
  props: {
    value: String,
    disabled: Boolean,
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
  computed: {},
  watch: {
    inputValue(value) {
      this.$emit('input',value)
    }
  },
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
</style>
