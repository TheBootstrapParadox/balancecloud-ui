<template>
  <span>
    <v-ons-input
      v-model="inputValue"
      class="form-control"
      :autocomplete="autocomponete"
      :autocorrect="autocorrect"
      :autocapitalize="autocapitalize"
      :type="type"
      :placeholder="placeholder"
    />
    <div class="form-control">
      <label class="left">
        <v-ons-checkbox
          :input-id="'show-password'"
          :value="true"
          v-model="inputIsShown"
        >
        </v-ons-checkbox>
      </label>
      <label class="center" :for="'show-password'">
        Show Password
      </label>
    </div>
  </span>
</template>

<script>
export default {
  name: 'PasswordInput',
  components: {},
  props: {
    value: String,
    autocomplete: {
      type: String,
      default: 'off'
    },
    autocorrect: {
      type: String,
      default: 'off'
    },
    autocapitalize: {
      type: String,
      default: 'off'
    },
    placeholder: {
      type: String,
      default: 'Enter password'
    }
  },
  data() {
    return {
      inputIsShown: false,
      inputValue: this.value
    }
  },
  computed: {
    type() {
      return this.inputIsShown ? 'text' : 'password'
    }
  },
  watch: {
    inputValue(val) {
      this.$emit('input',val)
    }
  },
  created() {},
  mounted() {},
  methods: {},
}
</script>

<style lang="scss">
</style>
