<script setup lang="ts">
import { ref, watch } from 'vue';

type DateInputType = 'date' | 'time' | 'datetime-local' | 'month' | 'week';

interface InputDateProps {
  modelValue: string;
  placeholder?: string;
  disabled?: boolean;
  type?: DateInputType;
}

const props = withDefaults(defineProps<InputDateProps>(), {
  placeholder: null,
  disabled: false,
  type: 'datetime-local'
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

defineExpose({ focus: () => input.value?.focus() });
</script>

<template>
  <q-input
    ref="input"
    v-model="inputValue"
    :label="placeholder"
    :type="type"
    v-bind="$attrs"
    :readonly="disabled"
  />
</template>
