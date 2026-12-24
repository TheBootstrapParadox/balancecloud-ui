<script setup lang="ts">
import {
  reactive, ref, computed, watch
} from 'vue';
import Card from 'primevue/card';
import ButtonGroup from 'primevue/buttongroup';
import Slider from 'primevue/slider';
import ToggleSwitch from 'primevue/toggleswitch';
import { Screen } from 'src/ui/screen';
import AppButton from './ui/AppButton.vue';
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
        if (props.show) doEmitFilter();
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
  <Transition name="slide">
    <Card v-show="show" class="tf" @keyup.escape="emit('cancel', true)">
      <template #content>
        <div class="list">
          <div class="item">
            <div class="item__section">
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
            </div>
          </div>
          <div class="item">
            <div class="item__section"> Days Back: {{ daysBack }} </div>
            <div class="item__section">
              <Slider
                v-model="state.data.daysBack"
                :min="state.daysBackMin"
                :max="state.daysBackMax"
                :step="30"
                aria-label="Days back"
                :pt="{ input: { role: 'slider' } }"
              />
            </div>
          </div>
          <div v-if="Screen.lt.md" class="item">
            <div class="item__section">
              <div class="caption"> Show </div>
              <ButtonGroup class="button-group button-group--spread">
                <AppButton
                  :color="state.data.showCleared ? 'primary' : 'info'"
                  rounded
                  dense
                  label="Cleared"
                  :aria-pressed="state.data.showCleared"
                  @click="state.data.showCleared = !state.data.showCleared"
                />
                <AppButton
                  :color="state.data.showFuture ? 'primary' : 'info'"
                  rounded
                  dense
                  label="Future"
                  :aria-pressed="state.data.showFuture"
                  @click="state.data.showFuture = !state.data.showFuture"
                />
              </ButtonGroup>
            </div>
          </div>
          <template v-if="Screen.gt.sm">
            <div class="item">
              <div class="item__section">
                <div class="item__label"> Show Cleared Transactions </div>
              </div>
              <div class="item__section item__section--side">
                <ToggleSwitch v-model="state.data.showCleared" aria-label="Show Cleared Transactions" />
              </div>
            </div>
            <div class="item">
              <div class="item__section">
                <div class="item__label"> Show Future Transactions </div>
              </div>
              <div class="item__section item__section--side">
                <ToggleSwitch v-model="state.data.showFuture" aria-label="Show Future Transactions" />
              </div>
            </div>
          </template>
        </div>
        <div class="actions">
          <AppButton
            flat
            icon="close"
            color="info"
            label="Cancel"
            @click="emit('cancel', true)"
          />
          <AppButton
            flat
            color="primary"
            icon="check"
            label="Filter"
            @click="doEmitFilter"
          />
        </div>
      </template>
    </Card>
  </Transition>
</template>

<style>
.tf {
  position: absolute;
  top: 00px;
  z-index: 10;
  width: 100%;
}
</style>
