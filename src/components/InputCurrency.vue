<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useStore } from 'vuex';

import type { VMoneyOptions } from 'v-money3';
import { Money3Component as Money } from 'v-money3';

const $store = useStore();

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

const currency = computed(() => $store.getters.settings.currency);

watch(
  () => inputValue.value,
  (value) => {
    if (value < 0) {
      emit('negative-pressed');
    }
    emit('update:modelValue', value);
  }
);

watch(
  () => props.modelValue,
  (value) => {
    inputValue.value = value;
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
