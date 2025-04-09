<script setup lang="ts">
import { ref, watch } from 'vue';

interface InputTextProps {
  modelValue: string;
  placeholder?: string;
  disabled?: boolean
}

const props = withDefaults(defineProps<InputTextProps>(), {
  placeholder: null,
  disabled: false
});

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>();

const inputValue = ref(props.modelValue);
const input = ref(null);
watch(() => props.modelValue, (newValue) => {
  inputValue.value = newValue;
});

watch(() => inputValue.value, () => {
  emit('update:modelValue', inputValue.value);
});

const focus = () => {
  input.value.focus();
};

defineExpose({ focus });

</script>

<template>
  <q-input
    ref="input"
    v-model="inputValue"
    :label="placeholder"
    v-bind="$attrs"
    :readonly="disabled"
    />
</template>
