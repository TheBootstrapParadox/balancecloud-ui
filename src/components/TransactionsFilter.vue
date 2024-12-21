<script setup lang="ts">
import {
  reactive, computed, watch, onMounted
} from 'vue';
import { useQuasar } from 'quasar';

import { FilterData } from 'src/types/filter-data';

interface TransactionsFilterProps {
  visible?: boolean;
  filters: FilterData;
}

interface TransactionFilterState {
  daysBackMin: number;
  daysBackMax: number;
  data: FilterData;
}

const emit = defineEmits<{
  'cancel': [cancelled: boolean];
  'filter-changed': [data: FilterData];
}>();

const props = withDefaults(defineProps<TransactionsFilterProps>(), {
  visible: false
});

const state = reactive<TransactionFilterState>({
  daysBackMin: 0,
  daysBackMax: 180,
  data: { ...props.filters }
});

const daysBack = computed(() => {
  switch (state.data.daysBack) {
    case state.daysBackMin:
      return 'No limit';
    default:
      return state.data.daysBack;
  }
});

defineExpose({ filterData: state.data });
const $q = useQuasar();

watch(
  () => state.data.daysBack,
  () => {
    state.data.daysBack = Number(state.data.daysBack);
  }
);

onMounted(() => {
  if (props.filters.name == null) {
    emit('filter-changed', { ...props.filters, name: '' });
  }
});
</script>

<template>
  <q-slide-transition appear>
    <q-card bordered class="tf shadow-1" @keyup.escape="emit('cancel', true)">
      <q-card-section>
        <q-list dense>
          <q-item>
            <q-item-section>
              <input-text
                ref="transactionName"
                v-model="state.data.name"
                spellcheck="true"
                type="text"
                :input-id="`input-name`"
                :autocapitalize="false"
                :autofocus="false"
                :clearable="true"
                placeholder="Filter by Transaction Name"
              />
            </q-item-section>
          </q-item>
          <q-item>
            <q-item-section> Days Back: {{ daysBack }} </q-item-section>
            <q-item-section>
              <q-slider
                v-model="state.data.daysBack"
                :min="state.daysBackMin"
                :max="state.daysBackMax"
                :step="30"
              />
            </q-item-section>
          </q-item>
          <q-item v-if="$q.screen.lt.md" class="q-mt-sm overflow-none">
            <q-item-section>
              <q-btn-group spread>
                <q-btn
                  :color="'primary'"
                  ripple
                  :outline="!state.data.showCleared"
                  label="Show cleared"
                  class="no-padding"
                  @click="state.data.showCleared = !state.data.showCleared"
                />
                <q-btn
                  :color="'primary'"
                  ripple
                  :outline="!state.data.showFuture"
                  label="Show future"
                  class="no-padding"
                  @click="state.data.showFuture = !state.data.showFuture"
                />
              </q-btn-group>
            </q-item-section>
          </q-item>
          <template v-if="$q.screen.gt.sm">
            <q-item>
              <q-item-section>
                <q-item-label> Show Cleared Transactions </q-item-label>
              </q-item-section>
              <q-item-section avatar>
                <q-toggle v-model="state.data.showCleared" />
              </q-item-section>
            </q-item>
            <q-item>
              <q-item-section>
                <q-item-label> Show Future Transactions </q-item-label>
              </q-item-section>
              <q-item-section avatar>
                <q-toggle v-model="state.data.showFuture" />
              </q-item-section>
            </q-item>
          </template>
        </q-list>
      </q-card-section>
      <q-card-actions align="right">
        <q-btn-group flat>
          <q-btn
            flat
            icon="close"
            color="info"
            label="Cancel"
            @click="emit('cancel', true)"
          />
          <q-btn
            flat
            color="primary"
            icon="check"
            label="Filter"
            @click="emit('filter-changed', state.data)"
          />
        </q-btn-group>
      </q-card-actions>
    </q-card>
  </q-slide-transition>
</template>

<style lang="scss">
.tf {
  position: absolute;
  top:00px;
  z-index: 10;
  width: 100%;
}
.electron .tf {
  top: 0px;
}
</style>
