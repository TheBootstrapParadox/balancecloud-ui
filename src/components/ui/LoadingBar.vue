<script setup lang="ts">
import ProgressBar from 'primevue/progressbar';
import { loading } from 'src/ui/loadingBar';
</script>

<template>
  <ProgressBar v-if="loading" class="loading-bar" mode="indeterminate" aria-label="Loading" />
</template>
