<template>
  <q-page class="transaction-totals" :style-fn="stylePage">
    <q-card class="dates">
      <q-card-section>
        <div class="row">
          <div class="col-1">
            <q-icon
              name="chevron_left"
              size="md"
              :disabled="isEarliest"
              @click="doGoPrevMonth"
            />
          </div>
          <div class="col-10 self-center text-center">
            Transaction Totals for
            {{ minDate | toMonth }} {{ minDate.substr(0, 4) }}
            <!-- {{ minDate | toLocaleDate }}
            to
            {{ maxDate | toLocaleDate }} -->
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
              :disabled="isLatest"
              @click="doGoNextMonth"
            />
          </div>
        </div>
      </q-card-section>
    </q-card>
    <!-- Skeleton -->
    <q-list v-if="!ready" bordered separator>
      <q-item
        v-for="idx in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]"
        :key="idx"
        class="q-py-md"
      >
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
              Math.abs(item.amount) | toCurrency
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
            {{ minDate | toMonth(true) }} {{ minDate.substr(0, 4) }}.
          </strong>
        </p>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script>
import api from 'src/api';
import { DateTime } from 'luxon';
import stylePage from 'src/utils/stylepage';

export default {
  name: 'TransactionTotals',
  mixins: [stylePage],
  data() {
    return {
      ready: false,
      totalsData: [],
      minDate: this.getMonth('start'),
      maxDate: this.getMonth('end'),
      apiDelay: null,
      isDatePickerVisible: false,
      earliestTransaction: null,
      latestTransaction: null
    };
  },
  computed: {
    accountId() {
      return this.$route.params.accountId;
    },
    isEarliest() {
      if (!this.minDate || !this.earliestTransaction) return null;
      const [year, month] = this.earliestTransaction.split('-');
      const earliestMonth = this.getMonth('start', year, month);
      return this.minDate <= earliestMonth;
    },
    isLatest() {
      if (!this.maxDate || !this.latestTransaction) return null;
      const [year, month] = this.latestTransaction.split('-');
      const latestMonth = this.getMonth('end', year, month);
      return this.maxDate >= latestMonth;
    }
  },
  watch: {
    '$store.getters.latestKey': {
      handler(keyEvent) {
        this.doKeyAction(keyEvent);
      }
    }
  },
  mounted() {
    this.getTotals();
  },
  methods: {
    getQuasarDateYearMonth(datetime) {
      return datetime?.substr(0, 7).replace('-', '/');
    },
    getMonth(type = null, year = null, month = null) {
      if (!type) {
        throw new Error('MissingParameterError: type must be declared');
      }
      const now = DateTime.utc();
      /* eslint-disable no-param-reassign */
      if (year == null) year = now.year;
      if (month == null) month = String(now.month).padStart(2, '0');
      /* eslint-enable no-param-reassign */
      const maxDay = new Date(year, month, 0).getDate();
      if (type === 'start') return `${year}-${month}-01`;
      return `${year}-${month}-${maxDay}`;
    },
    getTotals(isDelayed = false) {
      if (isDelayed) {
        clearTimeout(this.apiDelay);
        this.apiDelay = setTimeout(this.debouncedGetTotals, 120);
        return;
      }

      this.debouncedGetTotals();
    },
    debouncedGetTotals() {
      const minDate = DateTime.fromISO(`${this.minDate}T00:00:00`)
        .toUTC()
        .toString();
      const maxDate = DateTime.fromISO(`${this.maxDate}T23:59:59`)
        .toUTC()
        .toString();
      api
        .get(
          `/accounts/${this.accountId}/transaction-totals?min_date=${minDate}&max_date=${maxDate}`
        )
        .then(({ data, headers }) => {
          this.earliestTransaction = headers['x-earliest-transaction'];
          this.latestTransaction = headers['x-latest-transaction'];
          this.totalsData = data;
          this.ready = true;
        });
    },
    getItemClass(amount) {
      return amount < 0 ? 'negative' : 'positive';
    },
    assignDates(year = null, month = null) {
      this.minDate = `${this.getMonth('start', year, month)}`;
      this.maxDate = `${this.getMonth('end', year, month)}`;
    },
    doOpenDatePicker() {
      this.isDatePickerVisible = true;
    },
    doGoPrevMonth() {
      if (this.isEarliest) return;
      let [year, month] = this.minDate.split('-');
      month--;
      if (month < 1) {
        month = 12;
        year--;
      }
      this.assignDates(year, month);
      this.getTotals(true);
    },
    doGoNextMonth() {
      if (this.isLatest) return;
      let [year, month] = this.maxDate.split('-');
      month++;
      if (month > 12) {
        month = 1;
        year++;
      }
      this.assignDates(year, month);
      this.getTotals(true);
    },
    doOpenTransactionFilters(item) {
      const { name } = item;
      const { minDate, maxDate } = this;
      const filter = JSON.stringify({ name, minDate, maxDate });
      this.$router.push(
        `/app/accounts/${this.accountId}?filter=${btoa(filter)}`
      );
    },
    doKeyAction({
      ctrlKey, shiftKey, metaKey, key
    }) {
      if (ctrlKey || shiftKey || metaKey) {
        return;
      }

      switch (key) {
        case 'arrowleft':
          this.doGoPrevMonth();
          break;
        case 'arrowright':
          this.doGoNextMonth();
          break;
        default:
          break;
      }
    },
    handleDateInput(date, reason) {
      if (reason === 'year') {
        console.debug(this.$refs.dateInput.setView('Months'));
      } else if (reason === 'month') {
        const [year, month] = date.split('-');
        console.debug(year, month);
        this.assignDates(year, month);
        this.getTotals();
        this.$refs.datePopup.hide();
      } else {
        console.debug('weird');
      }
    }
  }
};
</script>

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
