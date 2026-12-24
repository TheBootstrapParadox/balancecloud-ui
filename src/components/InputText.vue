<script setup lang="ts">
import {
  computed, ref, useAttrs, useId, watch
} from 'vue';
import PInputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import AppField from './ui/AppField.vue';
import AppIcon from './ui/AppIcon.vue';

defineOptions({ inheritAttrs: false });

interface InputTextProps {
  modelValue: string;
  placeholder?: string;
  disabled?: boolean
  type?: string
  filled?: boolean
  clearable?: boolean
}

const props = withDefaults(defineProps<InputTextProps>(), {
  placeholder: null,
  disabled: false,
  type: 'text'
});

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>();

const attrs = useAttrs();
const id = useId();
const inputValue = ref(props.modelValue);
const input = ref(null);
const control = computed(() => (props.type === 'textarea' ? Textarea : PInputText));
const inputAttrs = computed(() => {
  // Everything but the class and style belongs to the control itself.
  /* eslint-disable @typescript-eslint/no-unused-vars */
  const {
    class: _class, style: _style, dense: _dense, inputId: _inputId,
    // The value is reported through update:modelValue only, never as a raw input event.
    onInput: _onInput, ...rest
  } = attrs;
  /* eslint-enable @typescript-eslint/no-unused-vars */
  return rest;
});
// Date and time controls always draw their own placeholder, so the label stays up.
const hasValue = computed(() => (
  (inputValue.value !== null && inputValue.value !== undefined && inputValue.value !== '')
  || /date|time|month|week/.test(props.type)
));

watch(() => props.modelValue, (newValue) => {
  inputValue.value = newValue;
});

watch(() => inputValue.value, () => {
  emit('update:modelValue', inputValue.value);
});

const focus = () => {
  input.value.$el.focus();
};

defineExpose({ focus });
</script>

<template>
  <AppField
    :class="attrs.class"
    :style="attrs.style"
    :label="placeholder"
    :for-id="id"
    :float="hasValue"
    :filled="filled"
    :readonly="disabled"
  >
    <component
      :is="control"
      v-bind="inputAttrs"
      :id="id"
      ref="input"
      v-model="inputValue"
      class="field__input"
      :type="type === 'textarea' ? undefined : type"
      :rows="type === 'textarea' ? 3 : undefined"
      :aria-label="placeholder"
      :readonly="disabled"
    />
    <span
      v-if="clearable && !disabled && inputValue"
      class="field__clear"
      role="button"
      tabindex="0"
      aria-label="Clear"
      @click="inputValue = null"
      @keyup.enter="inputValue = null"
    >
      <AppIcon name="cancel" />
    </span>
  </AppField>
</template>
