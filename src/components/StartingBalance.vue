<script setup lang="ts">
import { ref } from 'vue';

import api from 'src/api';
import type { Account } from 'src/types/models';

// TYPE DEFINITIONS
type StartingBalanceProps = {
  account: Account
}

// PROPS / EMITS
const props = defineProps<StartingBalanceProps>();

const emit = defineEmits<{
  'starting-balance-updated': []
}>();

// VM VARIABLES
const newStartingBalance = ref<number>(0);

// EVENT HANDLERS
async function doSaveAccount() {
  try {
    const account = { ...props.account };
    account.startingBalance = Number(newStartingBalance.value);
    await api.put(`/accounts/${account.id}`, account);
    emit('starting-balance-updated');
    newStartingBalance.value = null;
  } catch (error) {
    console.error(error);
    //
  }
}
</script>

<template>
  <q-card flat>
    <q-card-section class="q-ma-md">
      <div class="text-subtitle1">
        Enter your starting Balance
      </div>
      <q-form
        class="q-gutter-md"
        @submit.prevent="doSaveAccount"
      >
        <div class="row">
          <div class="col-8">
            <input-currency
              ref="newStartingBalance"
              v-model="newStartingBalance"
              type="text"
              pattern="[a-z]*"
              inputmode="decimal"
              step="0.01"
              input-id="input-amount"
              placeholder="Amount"
            />
          </div>
          <div class="col-4">
            <q-btn type="submit" color="primary" class="full-width" @click="doSaveAccount">
              Save
            </q-btn>
          </div>
        </div>
      </q-form>
    </q-card-section>
  </q-card>
</template>
