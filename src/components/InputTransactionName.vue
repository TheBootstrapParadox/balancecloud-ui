<script setup lang="ts">
import {
  ref,
  onMounted,
  inject
} from 'vue';
import { useQuasar } from 'quasar';
import { useTransactionsStore } from 'src/stores/transactionsStore';
import type { TransactionName } from 'src/types/models';
import type { FilterEventParameters } from 'src/types/interfaces';
import type { Messages } from 'src/utils/messages';
import { AxiosError } from 'axios';

interface Props {
  modelValue: string;
  autofocus?: boolean;
}

const props = withDefaults(defineProps<Props>(), { autofocus: false });
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const transactionsStore = useTransactionsStore();
const $q = useQuasar();
const $messages = inject<Messages>('messages');

const inputField = ref<HTMLInputElement>();
const transactionNamesList = ref<TransactionName[]>([]);
const _cleanList = ref<TransactionName[]>([]);

async function fetchTransactionNames(search: string = null) {
  try {
    const data = JSON.parse(JSON.stringify(transactionsStore.transactionNames));
    if (search) {
      transactionNamesList.value = data
        .filter((i: TransactionName) => i.name.toLowerCase().includes(search))
        .splice(0, 20);
    } else {
      transactionNamesList.value = data.splice(0, 20);
      _cleanList.value = JSON.parse(JSON.stringify(transactionNamesList.value));
    }
  } catch (error) {
    $messages.apiError(error as AxiosError<unknown>);
  }
}

function doFilterTransactionNames({
  val,
  update,
  abort
}: FilterEventParameters): void {
  if (!val?.length) {
    update(() => {
      transactionNamesList.value = _cleanList.value;
    });
    return;
  }
  if (val.length < 2) {
    abort();
    return;
  }

  const needle = val.toLowerCase();
  fetchTransactionNames(needle).then(() => {
    update(() => {
      /* */
    });
  });
}

defineExpose({
  focus() {
    inputField.value?.focus();
  }
});

onMounted(() => {
  fetchTransactionNames();
});
</script>

<template>
  <input-select
    ref="inputField"
    :model-value="modelValue"
    use-input
    spellcheck="true"
    type="text"
    class="form-item"
    :input-id="`input-name`"
    :options="transactionNamesList"
    :option-label="'name'"
    :option-value="'name'"
    :autofocus="autofocus"
    placeholder="Transaction name"
    @filter="doFilterTransactionNames"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
