<script setup lang="ts">
import {
  ref,
  reactive,
  computed,
  watch,
  inject,
  onMounted,
  onBeforeUnmount
} from 'vue';
import { useRouter, useRoute } from 'vue-router';
import type { AxiosError } from 'axios';
import type { Messages } from 'src/utils/messages';
import { DateTime } from 'luxon';
import Card from 'primevue/card';
import DatePicker from 'primevue/datepicker';
import Dialog from 'primevue/dialog';
import Skeleton from 'primevue/skeleton';
import AppIcon from 'src/components/ui/AppIcon.vue';

import api from 'src/api';
import { FilterData } from 'src/types/filter-data';
import { toCurrency, toMonth } from 'src/utils/filters';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

// INJECTIONS
const toolbarStore = useToolbarStore();
const keyeventsStore = useKeyeventsStore();
const $router = useRouter();
const $route = useRoute();

// PROPS / EMITS

// HTML REFS
const scrollArea = ref<HTMLElement>(null);

// VM VARIABLES
const $messages = inject<Messages>('messages');
const isReady = ref(false);
const loadFailed = ref(false);
const totalsData = reactive([]);
const minDate = ref();
const maxDate = ref();
const apiDelay = ref(null);
const isPickerOpen = ref(false);
const earliestTransaction = ref(null);
const latestTransaction = ref(null);

const accountId = computed(() => $route.params.accountId);

const isEarliest = computed((): boolean => {
  if (!minDate.value || !earliestTransaction.value) return false;
  const [year, month] = earliestTransaction.value.split('-');
  const earliestMonth = getMonth('start', year, month);
  return minDate.value <= earliestMonth;
});

const isLatest = computed(() => {
  if (!maxDate.value || !latestTransaction.value) return false;
  const [year, month] = latestTransaction.value.split('-');
  const latestMonth = getMonth('end', year, month);
  return maxDate.value >= latestMonth;
});

watch(
  () => keyeventsStore.latestKey,
  (keyEvent) => {
    doKeyAction(keyEvent);
  }
);

// EVENT HANDLERS
const doGoPrevMonth = () => {
  if (isEarliest.value) return;
  let [year, month] = minDate.value.split('-');
  month--;
  if (month < 1) {
    month = 12;
    year--;
  }
  assignDates(year, month);
  getTotals(true);
};
const doGoNextMonth = () => {
  if (isLatest.value) return;
  let [year, month] = maxDate.value.split('-');
  month++;
  if (month > 12) {
    month = 1;
    year++;
  }
  assignDates(year, month);
  getTotals(true);
};
const doOpenTransactionFilters = (item: FilterData) => {
  const { name } = item;

  const filter = JSON.stringify({
    name,
    minDate: minDate.value,
    maxDate: maxDate.value
  });
  $router.push(`/app/accounts/${accountId.value}?filter=${btoa(filter)}`);
};
const doKeyAction = ({
  ctrlKey,
  shiftKey,
  metaKey,
  key
}: KeyboardEvent) => {
  if (isLatest.value) return;
  if (ctrlKey || shiftKey || metaKey) {
    return;
  }

  switch (key) {
    case 'arrowleft':
      doGoPrevMonth();
      break;
    case 'arrowright':
      doGoNextMonth();
      break;
    default:
      break;
  }
};
const doCloseTimeline = () => {
  $router.back();
};
// Picking a month shows that month's totals.
const doPickMonth = (date: unknown) => {
  if (!(date instanceof Date)) return;
  assignDates(date.getFullYear(), date.getMonth() + 1);
  getTotals();
  isPickerOpen.value = false;
};

// OTHER FUNCTIONS
const getMonth = (
  type: string = null,
  year: number = null,
  month: number = null
) => {
  if (!type) {
    throw new RangeError('MissingParameterError: type must be declared');
  }
  const now = DateTime.utc();
  /* eslint-disable no-param-reassign */
  if (year == null) year = now.year;
  if (month == null) month = now.month;
  /* eslint-enable no-param-reassign */
  const maxDay = new Date(year, month, 0).getDate();
  if (type === 'start') return `${year}-${String(month).padStart(2, '0')}-01`;
  return `${year}-${String(month).padStart(2, '0')}-${maxDay}`;
};

const getTotals = (isDelayed = false) => {
  if (isDelayed) {
    clearTimeout(apiDelay.value);
    apiDelay.value = setTimeout(debouncedGetTotals, 120);
    return;
  }
  debouncedGetTotals();
};

const debouncedGetTotals = () => {
  const min = DateTime.fromISO(`${minDate.value}T00:00:00`).toUTC().toString();
  const max = DateTime.fromISO(`${maxDate.value}T23:59:59`).toUTC().toString();

  api
    .get(
      `/accounts/${accountId.value}/transaction-totals?min_date=${min}&max_date=${max}`
    )
    .then(({ data, headers }) => {
      earliestTransaction.value = headers['x-earliest-transaction'];
      latestTransaction.value = headers['x-latest-transaction'];
      totalsData.splice(0);
      totalsData.push(...data);
      loadFailed.value = false;
      isReady.value = true;
      scrollArea.value?.scrollTo?.({ top: 0, behavior: 'smooth' });
    })
    .catch((error: AxiosError) => {
      loadFailed.value = true;
      $messages.apiError(error);
    });
};
// The month picker works in local dates.
const toDate = (value: string) => (value ? DateTime.fromISO(value.substring(0, 10)).toJSDate() : undefined);
const pickerValue = computed(() => toDate(minDate.value));
const pickerMin = computed(() => toDate(earliestTransaction.value?.substring(0, 7)
  ? `${earliestTransaction.value.substring(0, 7)}-01` : null));
const pickerMax = computed(() => {
  const latest = toDate(latestTransaction.value);
  return latest ? DateTime.fromJSDate(latest).endOf('month').toJSDate() : undefined;
});

const getItemClass = (amount: number) => (amount < 0 ? 'negative' : 'positive');
const assignDates = (year: number = null, month: number = null) => {
  minDate.value = `${getMonth('start', year, month)}`;
  maxDate.value = `${getMonth('end', year, month)}`;
};

// INITIALIZATION / LIFECYCLE HOOKS
onMounted(() => {
  toolbarStore.addToolbarActionButton({
    button: {
      name: 'Close',
      icon: 'close',
      dataButtonType: 'toolbar-timeline-button',
      clickHandler: doCloseTimeline
    },
    end: true
  });

  minDate.value = getMonth('start');
  maxDate.value = getMonth('end');
  getTotals();
});

onBeforeUnmount(() => {
  toolbarStore.removeToolbarActionButton('Close');
  clearTimeout(apiDelay.value);
});
</script>

<template>
  <Transition name="slide" appear>
    <div class="page page--fill transaction-totals">
      <Card class="dates">
        <template #content>
          <div class="balance">
            <div class="balance__side">
              <AppIcon
                name="chevron_left"
                :class="['chevy', isEarliest ? 'cursor-not-allowed' : 'cursor-pointer']"
                @click="doGoPrevMonth"
              />
            </div>
            <div class="balance__body text-center cursor-pointer" role="button" tabindex="0" @click="isPickerOpen = true" @keyup.enter="isPickerOpen = true">
              Transaction Totals
              <template v-if="toMonth(minDate) === toMonth(maxDate)">
                for {{ toMonth(minDate) }} {{ minDate?.substr(0, 4) }}
              </template>
              <template v-else>
                from
                {{ toMonth(minDate) }} {{ minDate?.substr(0, 4) }}
                to
                {{ toMonth(maxDate) }} {{ maxDate?.substr(0, 4) }}
              </template>
            </div>
            <div class="balance__side balance__side--end">
              <AppIcon
                name="chevron_right"
                :class="['chevy', isLatest ? 'cursor-not-allowed' : 'cursor-pointer']"
                @click="doGoNextMonth"
              />
            </div>
          </div>
        </template>
      </Card>
      <Dialog v-model:visible="isPickerOpen" class="month-dialog" header="Choose a month" modal dismissable-mask>
        <DatePicker
          inline
          view="month"
          :model-value="pickerValue"
          :min-date="pickerMin"
          :max-date="pickerMax"
          @update:model-value="doPickMonth"
        />
      </Dialog>
      <!-- Skeleton -->
      <div v-if="!isReady && !loadFailed" class="list list--bordered">
        <div v-for="idx in 15" :key="idx" class="item item--tall">
          <div class="item__section">
            <Skeleton class="skeleton--text" />
            <Skeleton class="skeleton--caption" />
          </div>
        </div>
      </div>
      <!--/Skeleton -->

      <div
        v-if="totalsData.length"
        ref="scrollArea"
        class="scroll-area"
      >
        <div class="list list--bordered">
          <div v-for="item in totalsData" :key="item.name" class="item item--clickable item--tall">
            <div class="item__section" @click="doOpenTransactionFilters(item)">
              <div class="item__label item__label--line item__label--body">
                {{ item.name }}
              </div>
            </div>
            <div class="item__section item__section--side" @click="doOpenTransactionFilters(item)">
              <span :class="getItemClass(item.amount)">{{
                toCurrency(Math.abs(item.amount))
              }}</span>
            </div>
          </div>
        </div>
      </div>

      <Card v-else-if="loadFailed">
        <template #content>
          <h2>Totals could not be loaded</h2>
          <p>Check your connection and try again.</p>
        </template>
      </Card>

      <Card v-else-if="isReady">
        <template #content>
          <h2>Whoops</h2>
          <p>
            Looks like there is no data for
            <strong>
              {{ toMonth(minDate, true) }} {{ minDate?.substr(0, 4) }}.
            </strong>
          </p>
        </template>
      </Card>
    </div>
  </Transition>
</template>

<style>
.transaction-totals {
  .negative {
    color: var(--balance-negative);
  }

  .positive {
    color: var(--balance-positive);
  }
}
</style>
