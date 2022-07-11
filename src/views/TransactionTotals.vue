<template>
  <q-page class="transaction-totals">
    <q-card class="dates">
      <q-card-section>
        <template>
          <div class="row">
            <div class="col-1">
              <!-- <q-btn> -->
                <q-icon name="chevron_left"
                />
              <!-- </q-btn> -->
            </div>
            <div class="col-5">
              From:<br />{{ minDate }}
            </div>
            <div class="col-5">
              To:<br />{{ maxDate }}
            </div>
            <div class="col-1">
              <!-- <q-btn> -->
                <q-icon name="chevron_right"
                />
              <!-- </q-btn> -->
            </div>
          </div>
        </template>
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

    <q-list bordered separator>
      <q-item
        v-for="item in totalsData"
        :key="item.name"
        class="q-py-md"
      >
        <q-item-section @click="doOpenTransactionFilters(item)">
          <q-item-label :lines="1" class="text-body1">
            {{ item.name }}
          </q-item-label>
        </q-item-section>
        <q-item-section side @click="doOpenTransactionFilters(item)">
          <span :class="getItemClass(item.amount)">{{ Math.abs(item.amount) | toCurrency }}</span>
        </q-item-section>
      </q-item>
    </q-list>
  </q-page>
</template>

<script>
import api from 'src/api'
import moment from 'moment'

export default {
  name: 'TransactionTotals',
  data() {
    return {
      ready: false,
      totalsData: [],
      minDate: this.getMonthStart(),
      maxDate: this.getMonthEnd(),
    }
  },
  computed: {
    accountId() {
      return this.$route.params.accountId
    }
  },
  watch: {
    '$store.getters.latestKey': {
      handler(keyEvent) {
        this.doKeyAction(keyEvent)
      }
    },
  },
  mounted() {
    this.getTotals()
  },
  methods: {
    getMonthStart(year = null, month = null, day = null) {
      window.moment = moment;
      const minYear = year ?? moment.utc().format('YYYY')
      const minMonth = month ?? moment.utc().format('MM')
      const minDay = day ?? '01'
      return moment.utc().format(`${minYear}-${minMonth}-${minDay}`)
    },
    getMonthEnd(year = null, month = null, day = null) {
      const maxYear = year ?? moment.utc().format('YYYY')
      const maxMonth = month ?? moment.utc().format('MM')
      const maxDay = day ?? new Date(maxYear, maxMonth, 0).getDate()
      return moment.utc().format(`${maxYear}-${maxMonth}-${maxDay}`)
    },
    async getTotals() {
      const { data } = await api.get(`/accounts/${this.accountId}/transaction-totals?min_date=${this.minDate}&max_date=${this.maxDate}`)
      this.totalsData = data
      this.ready = true
    },
    getItemClass(amount) {
      return amount < 0 ? 'negative' : 'positive'
    },
    doOpenTransactionFilters(item) {
      const { name } = item
      const { minDate, maxDate } = this
      const filter = JSON.stringify({ name, minDate, maxDate })
      this.$router.push(`/app/accounts/${this.accountId}?filter=${btoa(filter)}`)
    },
    doKeyAction({ctrlKey, shiftKey, metaKey, key}) {
      console.log(keyEvent);
      if (ctrlKey || shiftKey || metaKey) {
        return;
      }

      switch (key) {
        case 'arrowleft':
          break;
        case 'arrowright':
      }
    }
  },
}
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
