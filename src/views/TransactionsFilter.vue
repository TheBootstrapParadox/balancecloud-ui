<template>
  <q-slide-transition appear>
    <q-card
      bordered
      class="tf shadow-1"
    >
      <q-card-section>
        <q-list dense>
          <q-item>
            <q-item-section>
              <input-text
                ref="transactionName"
                v-model="data.name"
                spellcheck="true"
                type="text"
                :input-id="`input-name`"
                :autocapitalize="false"
                :autofocus="false"
                placeholder="Transaction Name"
              />
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              Days Back: {{ daysBack }}
            </q-item-section>
            <q-item-section>
              <q-slider
                v-model="data.daysBack"
                :min="daysBackMin"
                :max="daysBackMax"
                :step="30"
              />
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label>
                Show Cleared Transactions
              </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle v-model="data.showCleared" />
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section>
              <q-item-label>
                Show Future Transactions
              </q-item-label>
            </q-item-section>
            <q-item-section avatar>
              <q-toggle v-model="data.showFuture" />
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn
          flat
          round
          color="info"
          @click="emit('cancel')"
        >
          Cancel
        </q-btn>
        <q-btn
          flat
          round
          color="primary"
          @click="emit('filter-changed', data)"
        >
          Save
        </q-btn>
      </q-card-actions>
    </q-card>
  </q-slide-transition>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { FilterData } from 'src/types/filter-data';

interface TransactionsFilterProps {
  visible: boolean
  filters?: FilterData
}

const props = withDefaults(defineProps<TransactionsFilterProps>(), {
  visible: false,
  filters: () => ({
    name: '',
    daysBack: 0,
    showCleared: false,
    showFuture: false
  })
});

const emit = defineEmits<{
  'cancel': [],
  'filter-changed': [data: FilterData]
}>();

const daysBackMin = 0;
const daysBackMax = 180;
const data = ref<FilterData>(props.filters);

const daysBack = computed(() => {
  switch (data.value.daysBack) {
    case daysBackMin:
      // case daysBackMax:
      return 'No limit';
    default:
      return data.value.daysBack;
  }
});

watch(() => data.value.daysBack, () => {
  data.value.daysBack = Number(data.value.daysBack);
});
</script>

<style lang="scss">
.tf {
  position: sticky;
  top: 50px;
  z-index: 10;
  width: 100%;
}
.electron .tf {
  top: 32px;
}

</style>
