<script setup lang="ts">
import {
  computed, ref, useId, watch
} from 'vue';
import type { VMoneyOptions } from 'v-money3';
import { Money3Component as Money } from 'v-money3';
import { useSettingsStore } from 'src/stores/settingsStore';
import AppField from './ui/AppField.vue';

const settingsStore = useSettingsStore();

const emit = defineEmits<{
  'update:modelValue': [value: number];
  'negative-pressed': [];
}>();

const props = withDefaults(
  defineProps<{
    modelValue: number;
    disabled?: boolean;
    placeholder?: string;
    moneyFormat?: Partial<VMoneyOptions>;
  }>(),
  {
    disabled: false,
    placeholder: null,
    moneyFormat: () => ({
      allowBlank: false,
      decimal: '.',
      disableNegative: true,
      masked: true,
      precision: 2,
      thousands: ','
    })
  }
);

const id = useId();
const inputValue = ref(props.modelValue);

const currency = computed(() => settingsStore.settings.currency);

// True while the field is being set from the parent, so that change is not sent back.
let showingParentValue = false;

watch(
  () => props.modelValue,
  (value) => {
    if (value === inputValue.value) return;
    showingParentValue = true;
    inputValue.value = value;
  }
);

watch(
  () => inputValue.value,
  (amount, prevAmount) => {
    if (showingParentValue) {
      showingParentValue = false;
      return;
    }
    if (props.disabled) {
      // A disabled amount keeps its value, even if the input received a change.
      inputValue.value = props.modelValue;
      return;
    }
    if (amount < 0) {
      emit('negative-pressed');
    }
    if (!prevAmount && amount !== 0 && Number.isInteger(amount)) {
      // The field counts typed digits as cents, so a whole number entered in one step
      // is cents too: 2500 means 25.00, as it does when typed one digit at a time.
      // Setting the value again runs this watcher once more, with the corrected amount.
      inputValue.value = amount / 100;
      return;
    }
    emit('update:modelValue', amount);
  }
);
</script>

<template>
  <AppField :label="placeholder" :for-id="id" float :readonly="disabled">
    <span class="field__prefix">{{ currency }}</span>
    <money
      :id="id"
      v-model.number="inputValue"
      class="field__input"
      :aria-label="placeholder"
      :disabled="disabled"
      :readonly="disabled"
      v-bind="moneyFormat"
    />
  </AppField>
</template>
