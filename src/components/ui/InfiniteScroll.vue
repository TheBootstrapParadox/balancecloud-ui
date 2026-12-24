<script setup lang="ts">
// Asks for the next page when the reader gets close to the bottom.
import {
  nextTick, onBeforeUnmount, onMounted, ref
} from 'vue';
import ProgressSpinner from 'primevue/progressspinner';
import scrollParent from './scrollParent';

const props = withDefaults(defineProps<{ offset?: number; initialIndex?: number }>(), {
  offset: 500,
  initialIndex: 0
});

const emit = defineEmits<{ load: [index: number, done: (stop?: boolean) => void] }>();

const root = ref<HTMLElement>(null);
const fetching = ref(false);
let index = props.initialIndex;
let working = true;
let container: HTMLElement = null;
let loadedHeight = -1;
let mounted = false;

function poll() {
  if (!working || fetching.value || !mounted) return;
  const { scrollHeight, scrollTop, clientHeight } = container;
  // Nothing has been laid out yet.
  if (!clientHeight) return;
  if (scrollHeight - scrollTop - clientHeight > props.offset) return;
  loadedHeight = scrollHeight;
  fetching.value = true;
  index += 1;
  emit('load', index, (stop?: boolean) => {
    fetching.value = false;
    if (stop) {
      working = false;
      return;
    }
    // Ask again straight away only if that page added something and still did not fill the view.
    nextTick(() => {
      if (mounted && container.scrollHeight > loadedHeight) poll();
    });
  });
}

function reset() {
  index = 0;
  loadedHeight = -1;
}

function resume() {
  working = true;
  nextTick(poll);
}

defineExpose({ reset, resume, poll });

onMounted(() => {
  mounted = true;
  container = scrollParent(root.value);
  container.addEventListener('scroll', poll, { passive: true });
  nextTick(poll);
});

onBeforeUnmount(() => {
  mounted = false;
  container?.removeEventListener('scroll', poll);
});
</script>

<template>
  <div ref="root">
    <slot />
    <div v-if="fetching" class="infinite__loading">
      <ProgressSpinner class="pull__spinner" aria-label="Loading" />
    </div>
  </div>
</template>
