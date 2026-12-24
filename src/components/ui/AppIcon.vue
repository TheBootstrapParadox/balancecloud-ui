<script setup lang="ts">
defineProps<{ name: string }>();
</script>

<template>
  <span class="material-icons icon" aria-hidden="true">{{ name }}</span>
</template>
