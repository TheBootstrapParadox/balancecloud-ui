<script setup lang="ts">
import { ref, watch } from 'vue';
import InputText from './InputText.vue';

interface InputNumberProps {
  modelValue: number;
  placeholder?: string;
  disabled?: boolean;
  min?: number;
}

const props = withDefaults(defineProps<InputNumberProps>(), {
  placeholder: null,
  disabled: false,
  min: null
});

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>();

const inputValue = ref(props.modelValue);
const input = ref(null);

watch(() => props.modelValue, (newValue) => {
  inputValue.value = newValue;
});

watch(() => inputValue.value, () => {
  emit('update:modelValue', Number(inputValue.value));
});

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <InputText
    ref="input"
    v-model.number="(inputValue as any)"
    :placeholder="placeholder"
    :min="min"
    type="number"
    :disabled="disabled"
  />
</template>
