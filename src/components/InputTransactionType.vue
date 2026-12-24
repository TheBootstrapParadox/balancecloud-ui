<script setup lang="ts">
import { computed } from 'vue';
import ButtonGroup from 'primevue/buttongroup';
import ToggleSwitch from 'primevue/toggleswitch';
import { Screen } from 'src/ui/screen';
import type { AccountType } from 'src/types/models';
import AppButton from './ui/AppButton.vue';

interface Props {
  modelValue: boolean; // true = deposit, false = withdrawal
  accountType?: AccountType | null;
}

const props = withDefaults(defineProps<Props>(), { accountType: null });
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const depositLabel = computed(() => props.accountType?.depositName || 'Deposit');
const withdrawalLabel = computed(() => props.accountType?.withdrawalName || 'Withdrawal');

const isDeposit = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});
</script>

<template>
  <div v-if="Screen.gt.sm" class="item half">
    <div class="item__section">
      <div class="item__label">
        {{ depositLabel }}?
      </div>
    </div>
    <div class="item__section item__section--side">
      <ToggleSwitch v-model="isDeposit" :aria-label="`${depositLabel}?`" />
    </div>
  </div>
  <div v-else class="item">
    <div class="item__section">
      <div class="caption">Type of transaction</div>
      <ButtonGroup class="button-group button-group--spread">
        <AppButton
          dense
          rounded
          :color="isDeposit ? 'primary' : 'info'"
          :label="depositLabel"
          :aria-pressed="isDeposit"
          @click="isDeposit = true"
        />
        <AppButton
          dense
          rounded
          :color="isDeposit ? 'info' : 'accent'"
          :label="withdrawalLabel"
          :aria-pressed="!isDeposit"
          @click="isDeposit = false"
        />
      </ButtonGroup>
    </div>
  </div>
</template>
