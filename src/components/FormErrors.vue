<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    errors: Array<string>
  }>(),
  {
    errors: () => ([])
  }
);
</script>

<template>
  <div class="errors">
    <div
      v-for="(error,idx) in props.errors"
      :key="idx"
    >
      {{ error }}
    </div>
</div>
</template>

<style lang="scss">
.errors {
  padding:0.25rem 1rem;
  border: 1px solid #f92122;
  color: #f92212;
  font-size:0.875rem;
}
</style>
