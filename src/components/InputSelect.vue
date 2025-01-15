<script setup lang="ts" type="module">
import { ref, watch } from 'vue';
import type { QSelect } from 'quasar';
import { useQuasar } from 'quasar';

import type { FilterEventParameters } from 'src/types/interfaces';
import type { DoneFn, AbortFn } from 'src/types/types';

type OnFilterEvent = (
  inputValue: string,
  doneFn: DoneFn,
  abortFn: AbortFn
) => void

/* eslint-disable @typescript-eslint/no-explicit-any */
interface InputSelectProps {
  useInput?: boolean
  disabled?: boolean
  placeholder?: string
  modelValue?: string | number
  options: any[]
  optionValue?: ((option: string | any) => any) | string | undefined
  optionLabel?: ((option: string | any) => any) | string | undefined
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const $q = useQuasar();

const props = withDefaults(defineProps<InputSelectProps>(), {
  useInput: false,
  disabled: false,
  placeholder: null,
  modelValue: null,
  optionLabel: null,
  optionValue: null
});

const emit = defineEmits<{
  'update:modelValue': [value: string | number],
  'new-value': [value: string | number],
  'filter': [filterEventParameters: FilterEventParameters]
}>();

const dataValue = ref<string | number>(props.modelValue);
const inputField = ref<QSelect>(null);

defineExpose({
  focus() {
    if (inputField.value) {
      if (props.modelValue) {
        inputField.value?.focus();
      } else {
        inputField.value?.showPopup();
      }
    } else {
      console.debug('sorry, buddy');
    }
  }
});

/*
const getLabel = (item) => (item && typeof item === 'object' && 'label' in item ? item.label : item)
const getValue = (item) => (item && typeof item === 'object' && 'value' in item ? item.value : item)
*/

const doUseInput = () => {
  if ($q.platform.is.ios) return;

  const { modelValue } = inputField.value;
  inputField.value.hidePopup();
  emit('update:modelValue', modelValue);
  inputField.value.updateInputValue(modelValue ?? '', false);
};

watch(() => dataValue.value, () => {
  emit('update:modelValue', dataValue.value);
});

// const doAddValue = (val, done) => {
//   this.$emit('new-value', { val, done });
// };

const doFilterInput: OnFilterEvent = (val: string, update: DoneFn, abort: AbortFn) => {
  emit('filter', { val, update, abort });
};
</script>

<template>
  <q-select
    v-if="!useInput"
    ref="inputField"
    v-model="dataValue"
    maxlength="1"
    emit-value
    map-options
    :label="placeholder"
    :options="options"
    :option-label="optionLabel"
    :option-value="optionValue"
    :readonly="disabled"
    v-bind="$attrs" />
  <q-select
    v-else
    ref="inputField"
    v-model="dataValue"
    emit-value
    use-input
    hide-selected
    fill-input
    :display-value="dataValue"
    :label="placeholder"
    :options="options"
    :option-label="optionLabel"
    :option-value="optionValue"
    :readonly="disabled"
    v-bind="$attrs"
    new-value-mode="add"
    @filter="doFilterInput"
    @keyup.enter="doUseInput" />
</template>

<style lang="scss"></style>
