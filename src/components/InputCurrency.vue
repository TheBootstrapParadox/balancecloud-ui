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

watch(
  () => inputValue.value,
  (amount, prevAmount) => {
    if (props.disabled) {
      // A disabled amount keeps its value, even if the input received a change.
      inputValue.value = props.modelValue;
      return;
    }
    if (amount < 0) {
      emit('negative-pressed');
    }
    if (!prevAmount) {
      const trippy = false;
      do {
        const powerOf10 = 10 ** (amount.toString().replace(/\..*/, '').match(/0+$/)?.[0].length ?? 0);
        if (amount / powerOf10 < 1) break;
        amount = amount / 100 / powerOf10;
        inputValue.value = amount;
      } while (trippy);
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
