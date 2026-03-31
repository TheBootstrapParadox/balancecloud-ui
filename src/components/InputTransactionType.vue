<script setup lang="ts">
import { computed } from 'vue';
import { useQuasar } from 'quasar';
import { useStore } from 'vuex';

interface Props {
  modelValue: boolean; // true = deposit, false = withdrawal
}

const props = defineProps<Props>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();

const $q = useQuasar();
const $store = useStore();

const account = computed(() => {
  // This will be used to get the account-specific deposit/withdrawal labels
  // For now, we use generic labels - the parent can pass account info if needed
  return null;
});

const isDeposit = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
});
</script>

<template>
  <div v-if="$q.screen.gt.sm" class="row">
    <q-item class="col-xs-6">
      <q-item-section>
        <q-item-label>
          Type
        </q-item-label>
      </q-item-section>
      <q-item-section avatar>
        <q-toggle
          v-model="isDeposit"
        />
      </q-item-section>
    </q-item>
  </div>
  <template v-else>
    <q-item>
      <q-item-section>
        <q-item-label class="text-caption q-pb-xs">Type of transaction</q-item-label>
        <q-btn-group spread unelevated>
          <q-btn
            dense
            rounded
            :color="isDeposit ? 'primary' : 'info'"
            label="Deposit"
            @click="isDeposit = true"
          />
          <q-btn
            dense
            rounded
            :color="isDeposit ? 'info' : 'accent'"
            label="Withdrawal"
            @click="isDeposit = false"
          />
        </q-btn-group>
      </q-item-section>
    </q-item>
  </template>
</template>
