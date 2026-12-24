<script setup lang="ts">
import { ref, watch } from 'vue';
import ButtonGroup from 'primevue/buttongroup';
import AppButton from './ui/AppButton.vue';

defineOptions({ inheritAttrs: false });

interface ButtonOptions {
  value: string
  label: string
  color?: string
  inactiveColor?: string
}
interface InputButtonGroupProps {
  placeholder?: string
  modelValue: string
  disabled?: boolean
  flat?: boolean
  rounded?: boolean
  dense?: boolean
  inactiveColor?: string
  options: ButtonOptions[]
}

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>();

const props = withDefaults(defineProps<InputButtonGroupProps>(), {
  placeholder: null,
  disabled: false,
  inactiveColor: null
});

const dataValue = ref<string>(props.modelValue);

watch(() => dataValue.value, () => {
  emit('update:modelValue', dataValue.value);
});

// Follow a value the parent sets later, not only the one it started with.
watch(() => props.modelValue, (value) => {
  dataValue.value = value;
});
</script>

<template>
  <div class="button-field">
    <div class="caption">
      {{ props.placeholder }}
    </div>

    <ButtonGroup v-if="options?.length" class="button-group button-group--spread">
      <AppButton
        v-for="(button, idx) in options"
        :key="idx"
        :label="button.label"
        :disabled="props.disabled"
        :dense="props.dense"
        :rounded="props.rounded"
        :flat="props.flat"
        :aria-pressed="dataValue == button.value"
        :color="dataValue == button.value ? button.color ?? 'primary' : button.inactiveColor || inactiveColor"
        :text-color="dataValue == button.value ? null : 'dark'"
        @click="dataValue = button.value"
      />
    </ButtonGroup>
  </div>
</template>
