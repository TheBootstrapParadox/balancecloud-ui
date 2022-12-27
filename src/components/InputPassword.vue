<template>
    <q-input
      v-model="inputValue"
      class="form-control"
      :autocomplete="autocomplete"
      :autocorrect="autocorrect"
      :autocapitalize="autocapitalize"
      :type="type"
      :dense="dense"
      :placeholder="placeholder"
    >
      <template #append>
        <q-icon
          :name="isInputShown ? 'visibility' : 'visibility_off'"
          class="cursor-pointer"
          @click="isInputShown = !isInputShown"
        />
      </template>
    </q-input>
</template>

<script>
export default {
  name: 'InputPassword',
  props: {
    value: {
      type: String,
      default: null,
    },
    autocomplete: {
      type: String,
      default: 'off',
    },
    autocorrect: {
      type: String,
      default: 'off',
    },
    autocapitalize: {
      type: String,
      default: 'off',
    },
    placeholder: {
      type: String,
      default: 'Enter password',
    },
    dense: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      isInputShown: false,
      inputValue: this.value,
    };
  },
  computed: {
    type() {
      return this.isInputShown ? 'text' : 'password';
    },
  },
  watch: {
    inputValue(val) {
      this.$emit('input', val);
    },
  },
};
</script>
