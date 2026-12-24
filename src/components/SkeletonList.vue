<script setup lang="ts">
import { computed } from 'vue';
import Skeleton from 'primevue/skeleton';

interface SkeletonListDefaults {
  length?: number;
}

const props = withDefaults(defineProps<SkeletonListDefaults>(), {
  length: 5
});
const list = computed(() => new Array(props.length));
</script>

<template>
  <div class="list list--bordered" role="list">
    <div v-for="(_, idx) in list" :key="idx" class="item item--tall" role="listitem">
      <div class="item__section">
        <Skeleton class="skeleton--text" />
        <Skeleton class="skeleton--caption" />
      </div>
    </div>
  </div>
</template>
