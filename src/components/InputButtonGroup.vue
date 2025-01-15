<script setup lang="ts" type="module">
import { ref, watch } from 'vue';
import type { QBtn, QBtnGroup } from 'quasar';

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
  ripple?: boolean
  dense?: boolean
  unelevated?: boolean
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
</script>

<template>
  <div>
    <q-item-label class="text-caption q-pb-xs">
      {{ props.placeholder }}
    </q-item-label>

    <q-btn-group
      v-if="options?.length"
      ref="buttonGroup"
      :dense="props.dense"
      :rounded="props.rounded"
      :unelevated="props.unelevated"
      :flat="props.flat"
      spread
    >
      <q-btn
        v-for="(button, idx) in options"
        :key="idx"
        v-bind="button"
        :disabled="props.disabled"
        :dense="props.dense"
        :rounded="props.rounded"
        :flat="props.flat"
        :ripple="props.ripple"
        :color="dataValue == button.value ? button.color ?? 'primary' : button.inactiveColor || inactiveColor"
        :text-color="dataValue == button.value ? null : 'dark'"
        @click="dataValue = button.value"
      />
    </q-btn-group>
  </div>
</template>
