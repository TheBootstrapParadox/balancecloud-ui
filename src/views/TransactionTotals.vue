<script setup lang="ts">
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount
} from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import { DateTime } from 'luxon';
import type { QScrollArea } from 'quasar';

import api from 'src/api';
import { FilterData } from 'src/types/filter-data';
import { useStylePage } from 'src/composables/useStylePage';
import { toCurrency, toMonth } from 'src/utils/filters';
import { useToolbarStore } from 'src/stores/toolbarStore';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

// INJECTIONS
const toolbarStore = useToolbarStore();
const keyeventsStore = useKeyeventsStore();
const $router = useRouter();
const $route = useRoute();
const $q = useQuasar();
const { stylePage, pageHeight } = useStylePage();

// PROPS / EMITS

// HTML REFS
const datePopup = ref(null);
const dateInput = ref(null);
const scrollArea = ref<QScrollArea>(null);

// VM VARIABLES
const isReady = ref(false);
const totalsData = reactive([]);
const minDate = ref();
const maxDate = ref();
const apiDelay = ref(null);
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
const handleDateInput = (date: string, reason: string) => {
  if (reason === 'year') {
    console.debug(dateInput.value.setView('Months'));
  } else if (reason === 'month') {
    const [year, month] = date.split('-');
    console.debug(year, month);
    assignDates(Number(year), Number(month));
    getTotals();
    datePopup.value.hide();
  } else {
    console.debug('weird');
  }
};

// OTHER FUNCTIONS
const getQuasarDateYearMonth = (datetime: string) => (
  datetime?.substr(0, 7).replace('-', '/')
);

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
      isReady.value = true;
      scrollArea.value?.setScrollPosition('vertical', 0, 1000);
    });
};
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
  <q-slide-transition appear>
    <q-page class="transaction-totals" :style-fn="stylePage">
      <q-card class="dates">
        <q-card-section>
          <div class="row">
            <div class="col-1">
              <q-icon
                name="chevron_left"
                size="md"
                :class="isEarliest ? 'cursor-not-allowed' : 'cursor-pointer'"
                @click="doGoPrevMonth"
              />
            </div>
            <div class="col-10 self-center text-center">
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
              <q-popup-proxy ref="datePopup">
                <q-date
                  ref="dateInput"
                  v-model="minDate"
                  emit-immediately
                  default-view="Months"
                  years-in-month-view
                  mask="YYYY-MM-DD"
                  :navigation-min-year-month="
                    getQuasarDateYearMonth(earliestTransaction)
                  "
                  :navigation-max-year-month="
                    getQuasarDateYearMonth(latestTransaction)
                  "
                  :default-year-month="getQuasarDateYearMonth(minDate)"
                  :landscape="$q.screen.gt.xs"
                  @input="handleDateInput"
                />
              </q-popup-proxy>
            </div>
            <div class="col-1">
              <q-icon
                name="chevron_right"
                size="md"
                :class="isLatest ? 'cursor-not-allowed' : 'cursor-pointer'"
                @click="doGoNextMonth"
              />
            </div>
          </div>
        </q-card-section>
      </q-card>
      <!-- Skeleton -->
      <q-list v-if="!isReady" bordered separator>
        <q-item v-for="idx in new Array(15).fill(0)" :key="idx" class="q-py-md">
          <q-item-section>
            <q-item-label :lines="1" class="text-body1">
              <q-skeleton type="text" />
            </q-item-label>
            <q-item-label caption>
              <q-skeleton type="text" />
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
      <!--/Skeleton -->

      <q-scroll-area
        v-if="totalsData.length"
        ref="scrollArea"
        :style="`height: ${pageHeight - 64}px`"
      >
        <q-list bordered separator>
          <q-item v-for="item in totalsData" :key="item.name" class="q-py-md">
            <q-item-section @click="doOpenTransactionFilters(item)">
              <q-item-label :lines="1" class="text-body1">
                {{ item.name }}
              </q-item-label>
            </q-item-section>
            <q-item-section side @click="doOpenTransactionFilters(item)">
              <span :class="getItemClass(item.amount)">{{
                toCurrency(Math.abs(item.amount))
              }}</span>
            </q-item-section>
          </q-item>
        </q-list>
      </q-scroll-area>

      <q-card v-else>
        <q-card-section>
          <h2>Whoops</h2>
          <p>
            Looks like there is no data for
            <strong>
              {{ toMonth(minDate, true) }} {{ minDate?.substr(0, 4) }}.
            </strong>
          </p>
        </q-card-section>
      </q-card>
    </q-page>
  </q-slide-transition>
</template>

<style lang="scss">
.transaction-totals {
  .negative {
    color: var(--balance-negative);
  }

  .positive {
    color: var(--balance-positive);
  }
}
</style>
