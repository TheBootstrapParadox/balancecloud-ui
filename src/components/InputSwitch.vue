<script setup lang="ts">
import { ref, watch } from 'vue';

interface InputSwitchProps {
  modelValue: boolean
  disabled?: boolean
  placeholder?: string
}

const props = withDefaults(defineProps<InputSwitchProps>(), {
  disabled: false,
  placeholder: null
});

const inputValue = ref(props.modelValue);

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>();

watch(() => inputValue.value, () => {
  emit('update:modelValue', inputValue.value);
});
</script>

<template>
  <q-toggle
    v-model="inputValue"
    :disable="disabled"
    left-label
  />
</template>
