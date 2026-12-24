<script setup lang="ts">
// The underlined field with a floating label that every form control sits in.
withDefaults(
  defineProps<{
    label?: string;
    forId?: string;
    float?: boolean;
    filled?: boolean;
    readonly?: boolean;
  }>(),
  { label: null, forId: null }
);
</script>

<template>
  <div class="field" :class="{ 'field--labelled': label, 'field--float': float, 'field--filled': filled, 'field--readonly': readonly }">
    <label v-if="label" class="field__label" :for="forId">{{ label }}</label>
    <div class="field__control">
      <slot />
    </div>
  </div>
</template>
