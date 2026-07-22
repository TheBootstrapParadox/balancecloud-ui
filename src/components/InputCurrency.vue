<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { VMoneyOptions } from 'v-money3';
import { Money3Component as Money } from 'v-money3';
import { useSettingsStore } from 'src/stores/settingsStore';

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

const inputValue = ref(props.modelValue);

const currency = computed(() => settingsStore.settings.currency);

watch(
  () => inputValue.value,
  (amount, prevAmount) => {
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
  <q-field
    v-model="inputValue"
    :prefix="currency"
    mask="###.##"
    fill-mask="0"
    :label="placeholder"
    :readonly="disabled"
    type="text"
    reverse-fill-mask
  >
    <!-- eslint-disable-next-line vue/no-template-shadow -->
    <template #control="{ id, floatingLabel }">
      <money
        v-show="floatingLabel"
        :id="id"
        v-model.number="inputValue"
        class="q-field__input"
        v-bind="moneyFormat"
      />
    </template>
  </q-field>
</template>
