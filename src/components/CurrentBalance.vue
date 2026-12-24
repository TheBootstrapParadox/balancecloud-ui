<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Account } from 'src/types/models';
import { toCurrency } from 'src/utils/filters';
import { useSettingsStore } from 'src/stores/settingsStore';
import Card from 'primevue/card';
import Skeleton from 'primevue/skeleton';
import vSwipe, { type SwipeDirection } from 'src/composables/swipe';
import AppIcon from './ui/AppIcon.vue';

interface AccountProps {
  account: Account;
  showAccountNavigation: boolean;
}

const settingsStore = useSettingsStore();

const props = defineProps<AccountProps>();

const root = ref<HTMLElement>(null);
defineExpose({ root });

const emit = defineEmits<{
  navigateTo: [direction: 'next' | 'prev'];
}>();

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

const showFuture = computed(() => settingsStore.setting('showFuture'));
const futureBalance = computed(
  () => props.account?.balance.amount !== props.account?.balance.futureAmount
);
const allowFuture = computed(() => showFuture.value && futureBalance.value);

const doHandleSwipe = (direction: SwipeDirection) => {
  if (direction === 'left') {
    emit('navigateTo', 'next');
  } else if (direction === 'right') {
    emit('navigateTo', 'prev');
  }
};
</script>

<template>
  <Card v-swipe="doHandleSwipe" class="current-balance non-selectable">
    <template #content>
      <div class="balance">
        <div class="balance__side">
          <AppIcon
            v-if="showAccountNavigation"
            data-testid="balance-previous"
            class="chevy previous cursor-pointer"
            name="chevron_left"
            @click="emit('navigateTo', 'prev')"
          />
        </div>
        <div class="balance__body">
          <template v-if="account && account.balance">
            <div class="caption">Balance</div>
            <div ref="root" class="balance__amounts">
              <div class="balance__amount">
                <span v-if="allowFuture">Current:</span>
                <span :class="amountClass">{{
                  toCurrency(account.balance.amount)
                }}</span>
              </div>
              <template v-if="allowFuture">
                <div class="balance__amount">
                  <span>Future:</span>
                  <template v-if="account && account.balance">
                    <span :class="futureAmountClass">{{
                      toCurrency(account.balance.futureAmount)
                    }}</span>
                  </template>
                  <template v-else>
                    <Skeleton />
                  </template>
                </div>
              </template>
            </div>
          </template>
          <template v-else>
            <Skeleton height="2rem" />
          </template>
        </div>
        <div class="balance__side balance__side--end">
          <AppIcon
            v-if="showAccountNavigation"
            data-testid="balance-next"
            class="chevy next cursor-pointer"
            name="chevron_right"
            @click="emit('navigateTo', 'next')"
          />
        </div>
      </div>
    </template>
  </Card>
</template>

<style>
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
