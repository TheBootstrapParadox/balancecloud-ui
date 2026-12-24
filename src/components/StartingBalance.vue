<script setup lang="ts">
import { ref } from 'vue';

import api from 'src/api';
import type { Account } from 'src/types/models';
import Card from 'primevue/card';
import AppButton from './ui/AppButton.vue';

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
  <Card class="starting-balance">
    <template #content>
      <div class="subtitle">
        Enter your starting Balance
      </div>
      <form @submit.prevent="doSaveAccount">
        <div class="columns">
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
            <AppButton type="submit" color="primary" class="full-width" @click="doSaveAccount">
              Save
            </AppButton>
          </div>
        </div>
      </form>
    </template>
  </Card>
</template>
