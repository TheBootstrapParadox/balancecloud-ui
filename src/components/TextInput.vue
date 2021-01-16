<template>
  <v-ons-input
    v-model="inputValue"
    :disabled="disabled"
    />
</template>

<script>
export default {
  name: 'TextInput',
  components: {},
  props: {
    value: String,
    disabled: Boolean,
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
