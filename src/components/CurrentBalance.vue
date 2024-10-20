<script setup lang="ts">
import { ref, computed } from 'vue';
import { useStore } from 'vuex';

import type { Account } from 'src/types/models';

import { toCurrency } from 'src/utils/filters';

interface AccountProps {
  account: Account
}

const store = useStore();

const props = defineProps<AccountProps>();

const root = ref<HTMLElement>(null);
defineExpose({ root });

const amountClass = computed(() => {
  let ac = 'black';
  if (props.account) {
    const negativeIsRed = props.account?.accountType.name !== 'Credit';
    const isBalanceNegative = props.account.balance.amount < 0;
    if (isBalanceNegative && negativeIsRed) {
      ac = 'red';
    }
  }
  return ac;
});

const futureAmountClass = computed(() => {
  let ac = 'black';
  if (props.account) {
    const negativeIsRed = props.account?.accountType.name !== 'Credit';
    const isBalanceNegative = props.account?.balance.futureAmount < 0;
    if (negativeIsRed && isBalanceNegative) {
      ac = 'red';
    }
  }
  return ac;
});

const showFuture = computed(() => store.getters.setting('showFuture'));
const futureBalance = computed(() => (
  props.account?.balance.amount !== props.account?.balance.futureAmount
));
const allowFuture = computed(() => showFuture.value && futureBalance.value);
</script>

<template>
  <q-card class="current-balance">
    <q-card-section>
      <template v-if="account && account.balance">
        <div class="text-caption">Balance</div>
        <div ref="root" class="row">
          <div class="col">
           <span  v-if="allowFuture">Current:</span>
            <span :class="amountClass">{{
              toCurrency(account.balance.amount)
            }}</span>
          </div>
          <template v-if="allowFuture">
            <div class="col">
              <span>Future:</span>
              <template v-if="account && account.balance">
                <span :class="futureAmountClass">{{
                  toCurrency(account.balance.futureAmount)
                }}</span>
              </template>
              <template v-else>
                <q-skeleton type="rect" />
              </template>
            </div>
          </template>
        </div>
      </template>
      <template v-else>
        <q-skeleton type="rect" />
      </template>
    </q-card-section>
  </q-card>
</template>

<style lang="scss">
.current-balance {
  position: sticky;
  top: 0;
  z-index: 5;

  .black {
    color: var(--balance-positive);
  }
  .red {
    color: var(--balance-negative);
  }
  .flexy {
    display: flex;
    justify-content: space-between;

    .chevy {
      padding-right: 0.5rem;
      transition: 0.3s all;
      transform: rotateZ(0deg) translate3d(0, 0, 0);

      &.future {
        transform: rotateZ(90deg) translate3d(0.25rem, 0.25rem, 0.25rem);
      }
    }
  }
}
</style>
