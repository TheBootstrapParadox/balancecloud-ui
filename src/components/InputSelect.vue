<script setup lang="ts">
// Two controls behind one name: a plain select (PrimeVue's Select), and with use-input
// a box that filters suggestions as the user types and also accepts new text.
import {
  computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch
} from 'vue';
import Select from 'primevue/select';
import PInputText from 'primevue/inputtext';
import { Platform } from 'src/ui/platform';
import AppField from './ui/AppField.vue';
import AppIcon from './ui/AppIcon.vue';

import type { FilterEventParameters } from 'src/types/interfaces';

defineOptions({ inheritAttrs: false });

/* eslint-disable @typescript-eslint/no-explicit-any */
interface InputSelectProps {
  useInput?: boolean
  disabled?: boolean
  placeholder?: string
  modelValue?: string | number
  options: any[]
  optionValue?: ((option: string | any) => any) | string | undefined
  optionLabel?: ((option: string | any) => any) | string | undefined
  autofocus?: boolean
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const props = withDefaults(defineProps<InputSelectProps>(), {
  useInput: false,
  disabled: false,
  placeholder: null,
  modelValue: null,
  optionLabel: null,
  optionValue: null
});

const emit = defineEmits<{
  'update:modelValue': [value: string | number],
  'filter': [filterEventParameters: FilterEventParameters]
}>();

const attrs = useAttrs();
const id = useId();
const dataValue = ref<string | number>(props.modelValue);
const select = ref(null);
const input = ref(null);

// Options are either plain values or objects with a label and a value.
const read = (option: unknown, key: InputSelectProps['optionLabel'], fallback: string) => {
  if (typeof key === 'function') return key(option);
  if (option && typeof option === 'object') return (option as Record<string, unknown>)[key || fallback];
  return option;
};
const labelOf = (option: unknown) => read(option, props.optionLabel, 'label') as string;
const valueOf = (option: unknown) => read(option, props.optionValue, 'value') as string | number;

const restAttrs = computed(() => {
  /* eslint-disable @typescript-eslint/no-unused-vars */
  const {
    class: _class, style: _style, dense: _dense, inputId: _inputId, type: _type, ...rest
  } = attrs;
  /* eslint-enable @typescript-eslint/no-unused-vars */
  return rest;
});
// An option such as "none" can stand for the empty value, and then the label floats too.
const hasValue = computed(() => (dataValue.value !== null && dataValue.value !== undefined && dataValue.value !== '')
  || (!props.useInput && props.options?.some((o) => valueOf(o) === dataValue.value && !!labelOf(o))));

// The text in the box of the filtering control.
const text = ref(String(props.modelValue ?? ''));
const open = ref(false);
const highlighted = ref(-1);
let debounce: ReturnType<typeof setTimeout> = null;

const hide = () => {
  open.value = false;
  highlighted.value = -1;
};

function filter(val: string) {
  emit('filter', {
    val,
    update: (callbackFn) => {
      callbackFn();
      highlighted.value = -1;
      open.value = true;
    },
    abort: hide
  });
}

// Set while the box takes focus by itself, which must not open the suggestions.
let isAutofocusing = false;

function show() {
  if (props.disabled || open.value || isAutofocusing) return;
  filter('');
}

function onInput(event: Event) {
  text.value = (event.target as HTMLInputElement).value;
  clearTimeout(debounce);
  debounce = setTimeout(() => filter(text.value), 500);
}

function choose(value: string | number) {
  clearTimeout(debounce);
  dataValue.value = value;
  text.value = String(value ?? '');
  hide();
}

function onEnter(event: KeyboardEvent) {
  if (highlighted.value >= 0) {
    event.preventDefault();
    choose(valueOf(props.options[highlighted.value]));
    return;
  }
  // Text that matches no suggestion is kept as a new value. iOS only takes a suggestion.
  if (Platform.is.ios) return;
  event.preventDefault();
  choose(text.value);
  emit('update:modelValue', text.value);
}

function move(step: number) {
  if (!open.value) {
    show();
    return;
  }
  const count = props.options.length;
  if (count) highlighted.value = (highlighted.value + step + count) % count;
}

// Leaving the box without picking or pressing Enter restores the current value.
function onBlur() {
  clearTimeout(debounce);
  text.value = String(dataValue.value ?? '');
  hide();
}

defineExpose({
  focus() {
    if (props.useInput) {
      input.value?.$el.focus();
      if (!props.modelValue) show();
    } else if (props.modelValue) {
      select.value?.$el.querySelector('[role="combobox"]')?.focus();
    } else {
      select.value?.show();
    }
  }
});

watch(() => dataValue.value, () => {
  emit('update:modelValue', dataValue.value);
});

// Follow a value the parent changes later, not only the one it started with.
watch(() => props.modelValue, (value) => {
  dataValue.value = value;
  text.value = String(value ?? '');
});

onMounted(() => {
  if (props.useInput && props.autofocus) {
    nextTick(() => {
      isAutofocusing = true;
      input.value?.$el.focus();
      isAutofocusing = false;
    });
  }
});

onBeforeUnmount(() => clearTimeout(debounce));
</script>

<template>
  <AppField
    :class="['field--select', attrs.class]"
    :style="attrs.style"
    :label="placeholder"
    :for-id="id"
    :float="hasValue || !!text && useInput"
    :readonly="disabled"
    v-bind="useInput ? {} : restAttrs"
  >
    <Select
      v-if="!useInput"
      ref="select"
      v-model="dataValue"
      class="field__input"
      :options="options"
      :option-label="labelOf"
      :option-value="valueOf"
      :disabled="disabled"
      :aria-label="placeholder"
      :label-id="id"
    >
      <template #dropdownicon>
        <AppIcon name="arrow_drop_down" />
      </template>
    </Select>
    <template v-else>
      <PInputText
        v-bind="restAttrs"
        :id="id"
        ref="input"
        class="field__input"
        role="combobox"
        type="text"
        autocomplete="off"
        :aria-expanded="open"
        :aria-label="placeholder"
        :readonly="disabled"
        :value="text"
        @input="onInput"
        @focus="show"
        @click="show"
        @blur="onBlur"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter="onEnter"
        @keydown.esc="hide"
      />
      <AppIcon name="arrow_drop_down" />
      <ul v-if="open && options.length" class="menu" role="listbox">
        <li
          v-for="(option, idx) in options"
          :key="idx"
          class="menu__option"
          :class="{ 'menu__option--highlighted': idx === highlighted, 'menu__option--selected': valueOf(option) === dataValue }"
          role="option"
          :aria-selected="valueOf(option) === dataValue"
          @mousedown.prevent
          @click="choose(valueOf(option))"
        >
          {{ labelOf(option) }}
        </li>
      </ul>
    </template>
  </AppField>
</template>
