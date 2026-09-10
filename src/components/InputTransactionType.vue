<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import type { AccountType } from 'src/types/models';

interface Props {
  modelValue: boolean; // true = deposit, false = withdrawal
  accountType?: AccountType | null;
}

const props = withDefaults(defineProps<Props>(), { accountType: null });
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const $q = useQuasar();

const depositLabel = computed(() => props.accountType?.depositName || 'Deposit');
const withdrawalLabel = computed(() => props.accountType?.withdrawalName || 'Withdrawal');

const isDeposit = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});
</script>

<template>
  <q-item v-if="$q.screen.gt.sm" class="col-xs-6">
    <q-item-section>
      <q-item-label>
        {{ depositLabel }}?
      </q-item-label>
    </q-item-section>
    <q-item-section avatar>
      <q-toggle
        v-model="isDeposit"
      />
    </q-item-section>
  </q-item>
  <q-item v-else>
    <q-item-section>
      <q-item-label class="text-caption q-pb-xs">Type of transaction</q-item-label>
      <q-btn-group spread unelevated>
        <q-btn
          dense
          rounded
          :color="isDeposit ? 'primary' : 'info'"
          :label="depositLabel"
          @click="isDeposit = true"
        />
        <q-btn
          dense
          rounded
          :color="isDeposit ? 'info' : 'accent'"
          :label="withdrawalLabel"
          @click="isDeposit = false"
        />
      </q-btn-group>
    </q-item-section>
  </q-item>
</template>
