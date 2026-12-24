<script setup lang="ts">
import {
  computed, ref, useId, watch
} from 'vue';
import { useSettingsStore } from 'src/stores/settingsStore';
import AppField from './ui/AppField.vue';

const settingsStore = useSettingsStore();

const emit = defineEmits<{
  'update:modelValue': [value: number];
  'negative-pressed': [];
}>();

const props = withDefaults(
  defineProps<{
    modelValue: number;
    disabled?: boolean;
    placeholder?: string;
  }>(),
  {
    disabled: false,
    placeholder: null
  }
);

// The largest amount the field accepts: 9,999,999,999.99.
const MAX_CENTS = 999_999_999_999;
const MAX_DIGITS = String(MAX_CENTS).length;

const id = useId();
const currency = computed(() => settingsStore.settings.currency);

// The amount is held as whole cents, and the text is always formatted from it, so the value
// saved is the value shown.
const cents = ref(toCents(props.modelValue));
const text = ref(formatCents(cents.value));

// A minus sign is never saved: the amount is shown without it, as it always was.
function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(Math.abs(amount) * 100);
}

function formatCents(value: number): string {
  const digits = String(value).padStart(3, '0');
  const whole = digits.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${whole}.${digits.slice(-2)}`;
}

function digitsOf(value: string): string {
  return value.replace(/\D/g, '');
}

// Where the caret goes after `count` digits, so that an edit in the middle keeps the caret there.
function caretAfterDigits(formatted: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i])) {
      seen += 1;
      if (seen === count) return i + 1;
    }
  }
  return formatted.length;
}

// Reads a pasted amount as written: "12.5" is 12.50, "1,250.00" is 1250.00. Returns null when the
// text is not an amount with at most two decimals, or is larger than the field accepts.
function parseAsWritten(pasted: string): { cents: number; negative: boolean } | null {
  const negative = /^-/.test(pasted);
  const body = pasted.replace(/^[-+]\s*/, '');
  if (!/\d/.test(body)) return null;
  const match = body.match(/^(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d*))?$/);
  if (!match) return null;
  const [, wholePart, decimals] = match;
  if (decimals !== undefined && decimals.length > 2) return null;
  const whole = Number((wholePart ?? '0').replace(/,/g, ''));
  const fraction = Number(((decimals ?? '') + '00').slice(0, 2));
  const value = whole * 100 + fraction;
  if (value > MAX_CENTS) return null;
  return { cents: value, negative };
}

// The caret keeps the same number of digits after it, so an edit near the end stays near the end.
function setAmount(value: number, input?: HTMLInputElement, digitsAfterCaret = 0) {
  const changed = value !== cents.value;
  cents.value = value;
  text.value = formatCents(value);
  if (input) {
    input.value = text.value;
    const digitsBefore = Math.max(0, digitsOf(text.value).length - digitsAfterCaret);
    const position = caretAfterDigits(text.value, digitsBefore);
    input.setSelectionRange(position, position);
  }
  if (changed) {
    emit('update:modelValue', value / 100);
  }
}

// The parent sets the amount: the field shows it, and that change is not sent back.
watch(
  () => props.modelValue,
  (value) => {
    const next = toCents(value);
    if (next === cents.value) return;
    cents.value = next;
    text.value = formatCents(next);
  }
);

function restore(input: HTMLInputElement) {
  input.value = text.value;
  input.setSelectionRange(input.value.length, input.value.length);
}

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  if (props.disabled) {
    // A disabled amount keeps its value, even if the input received a change.
    restore(input);
    return;
  }
  const raw = input.value;
  if (raw.includes('-')) {
    emit('negative-pressed');
  }
  const digitsAfterCaret = digitsOf(raw.slice(input.selectionStart ?? raw.length)).length;
  const digits = digitsOf(raw).replace(/^0+(?=\d)/, '');
  const value = digits === '' ? 0 : Number(digits);
  if (digits.length > MAX_DIGITS || value > MAX_CENTS) {
    // Typing past the largest amount is ignored.
    restore(input);
    return;
  }
  setAmount(value, input, digitsAfterCaret);
}

function onPaste(event: ClipboardEvent) {
  const input = event.target as HTMLInputElement;
  // Every paste is handled here, so the browser never formats it.
  event.preventDefault();
  if (props.disabled) return;
  const pasted = (event.clipboardData?.getData('text') ?? '').trim();
  if (/^[-+]?\d+$/.test(pasted)) {
    // Digits without a point are cents, as they are when typed: the pasted text replaces the
    // selection, then is read as typed digits.
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    input.value = input.value.slice(0, start) + pasted + input.value.slice(end);
    input.setSelectionRange(start + pasted.length, start + pasted.length);
    onInput(event);
    return;
  }
  const amount = parseAsWritten(pasted);
  if (!amount) {
    // Not an amount: the value stays as it is.
    restore(input);
    return;
  }
  if (amount.negative) {
    emit('negative-pressed');
  }
  // A pasted amount with a point replaces the whole amount.
  setAmount(amount.cents, input);
}
</script>

<template>
  <AppField :label="placeholder" :for-id="id" float :readonly="disabled">
    <span class="field__prefix">{{ currency }}</span>
    <input
      :id="id"
      :value="text"
      class="field__input"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      :aria-label="placeholder"
      :disabled="disabled"
      :readonly="disabled"
      @input="onInput"
      @paste="onPaste"
    >
  </AppField>
</template>
