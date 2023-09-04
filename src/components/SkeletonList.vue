<script setup lang="ts">
import { computed } from 'vue';

interface SkeletonListDefaults {
  length?: number;
}

const props = withDefaults(defineProps<SkeletonListDefaults>(), {
  length: 5
});
const list = computed(() => new Array(props.length));
</script>

<template>
    <!-- Skeleton -->
    <q-list bordered separator>
    <q-item
      v-for="idx in list"
      :key="idx"
      class="q-py-md"
    >
      <q-item-section>
        <q-item-label :lines="1" class="text-body1">
          <q-skeleton type="text" />
        </q-item-label>
        <q-item-label caption>
          <q-skeleton type="text" />
        </q-item-label>
      </q-item-section>
    </q-item>
  </q-list>
  <!--/Skeleton -->
</template>
