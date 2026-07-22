<script setup lang="ts">
import {
  reactive, ref, computed, watch
} from 'vue';
import { useQuasar } from 'quasar';
import { useKeyeventsStore } from 'src/stores/keyeventsStore';

import { FilterData } from 'src/types/filter-data';
import InputText from './InputText.vue';

interface TransactionsFilterProps {
  show: boolean;
  modelValue: FilterData;
}

interface TransactionFilterState {
  daysBackMin: number;
  daysBackMax: number;
  data: FilterData;
}

const emit = defineEmits<{
  'cancel': [cancelled: boolean];
  'submit': [data: FilterData];
  'update:modelValue': [data: FilterData];
}>();

const props = defineProps<TransactionsFilterProps>();

const transactionName = ref<typeof InputText>(null);

const state = reactive<TransactionFilterState>({
  daysBackMin: 0,
  daysBackMax: 180,
  data: { ...props.modelValue }
});

const daysBack = computed(() => {
  switch (state.data.daysBack) {
    case state.daysBackMin:
      return 'No limit';
    default:
      return state.data.daysBack;
  }
});

const doEmitFilter = () => {
  console.log(state.data);
  emit('update:modelValue', { ...state.data });
  emit('submit', { ...state.data });
};

defineExpose({ filterData: state.data });
const keyeventsStore = useKeyeventsStore();
const $q = useQuasar();

watch(
  () => state.data.daysBack,
  () => {
    state.data.daysBack = Number(state.data.daysBack);
  }
);

watch(
  () => keyeventsStore.latestKey,
  (keyEvent) => {
    const {
      key, ctrlKey, shiftKey, metaKey, altKey
    } = keyEvent;
    if (ctrlKey || shiftKey || metaKey || altKey) return;
    switch (key) {
      case 'enter':
        doEmitFilter();
        break;
      case 'escape':
        emit('cancel', true);
        break;
      default:
        break;
    }
  }
);

watch(
  () => state.data.name,
  () => {
    if (state.data.name == null) state.data.name = '';
    state.data.name = state.data.name.trim();
  }
);

watch(
  () => props.show,
  () => {
    if (!props.show) return;
    // For compatibility with an older version, so that null is not persisted throughout the app
    if (props.modelValue.name == null) {
      emit('update:modelValue', { ...props.modelValue, name: '' });
    }
    state.data = { ...props.modelValue };
    transactionName.value?.focus();
  }
);
</script>

<template>
  <q-slide-transition v-show="show" appear>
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
              <q-item-label class="q-mb-xs text-caption"> Show </q-item-label>
              <q-btn-group unelevated spread>
                <q-btn
                  :color="state.data.showCleared ? 'primary' : 'info'"
                  ripple
                  rounded
                  dense
                  label="Cleared"
                  @click="state.data.showCleared = !state.data.showCleared"
                />
                <q-btn
                  :color="state.data.showFuture ? 'primary' : 'info'"
                  ripple
                  rounded
                  dense
                  label="Future"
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
            @click="doEmitFilter"
          />
        </q-btn-group>
      </q-card-actions>
    </q-card>
  </q-slide-transition>
</template>

<style lang="scss">
.tf {
  position: absolute;
  top: 00px;
  z-index: 10;
  width: 100%;
}
.electron .tf {
  top: 0px;
}
</style>
