<script setup lang="ts">
// PrimeVue's button with the app's colours and the flat, outlined and floating looks.
import { computed } from 'vue';
import Button from 'primevue/button';

const props = withDefaults(
  defineProps<{
    label?: string;
    icon?: string;
    color?: string;
    textColor?: string;
    flat?: boolean;
    outline?: boolean;
    round?: boolean;
    rounded?: boolean;
    dense?: boolean;
    fab?: boolean;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
  }>(),
  {
    label: null, icon: null, color: null, textColor: null, type: 'button'
  }
);

const classes = computed(() => [
  'btn',
  props.color ? `btn--${props.color}` : null,
  props.textColor ? `btn--text-${props.textColor}` : null,
  {
    'btn--flat': props.flat,
    'btn--outline': props.outline,
    'btn--round': props.round || props.fab,
    'btn--rounded': props.rounded,
    'btn--dense': props.dense,
    'btn--fab': props.fab
  }
]);
</script>

<template>
  <Button :class="classes" :type="type" :disabled="disabled">
    <slot>
      <span v-if="icon" class="material-icons icon" aria-hidden="true">{{ icon }}</span>
      <span v-if="label" class="btn__label">{{ label }}</span>
    </slot>
  </Button>
</template>
