<script setup lang="ts">
// Drag down from the top of the list to reload it.
import { onBeforeUnmount, ref } from 'vue';
import ProgressSpinner from 'primevue/progressspinner';
import AppIcon from './AppIcon.vue';
import scrollParent from './scrollParent';

const emit = defineEmits<{ refresh: [done: () => void] }>();

const TRIGGER = 65;
const root = ref<HTMLElement>(null);
const distance = ref(0);
const refreshing = ref(false);
let startY: number = null;
let pulled = false;

const y = (e: MouseEvent | TouchEvent) => ('touches' in e ? (e.touches[0] ?? e.changedTouches[0]).clientY : e.clientY);

function begin(e: MouseEvent | TouchEvent) {
  pulled = false;
  if (refreshing.value || scrollParent(root.value).scrollTop > 0) return;
  startY = y(e);
}

function move(e: MouseEvent | TouchEvent) {
  if (startY === null) return;
  const dy = y(e) - startY;
  if (dy <= 0) {
    distance.value = 0;
    return;
  }
  if (e.cancelable) e.preventDefault();
  pulled = dy > 10;
  distance.value = Math.min(dy / 2, TRIGGER + 20);
}

function done() {
  refreshing.value = false;
  distance.value = 0;
}

function end() {
  if (startY === null) return;
  startY = null;
  if (distance.value < TRIGGER) {
    distance.value = 0;
    return;
  }
  refreshing.value = true;
  emit('refresh', done);
}

function mouseEnd() {
  document.removeEventListener('mousemove', move);
  document.removeEventListener('mouseup', mouseEnd);
  end();
}

function mouseStart(e: MouseEvent) {
  if (e.button !== 0) return;
  begin(e);
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', mouseEnd);
}

function onClick(e: Event) {
  if (!pulled) return;
  pulled = false;
  e.stopPropagation();
}

onBeforeUnmount(() => {
  document.removeEventListener('mousemove', move);
  document.removeEventListener('mouseup', mouseEnd);
});
</script>

<template>
  <div
    ref="root"
    class="pull"
    @mousedown="mouseStart"
    @touchstart.passive="begin"
    @touchmove="move"
    @touchend="end"
    @touchcancel="end"
    @click.capture="onClick"
  >
    <div v-if="distance || refreshing" class="pull__indicator" :style="{ height: `${refreshing ? 48 : distance}px` }">
      <ProgressSpinner v-if="refreshing" class="pull__spinner" aria-label="Refreshing" />
      <AppIcon v-else name="refresh" :style="{ transform: `rotate(${distance * 4}deg)` }" />
    </div>
    <slot />
  </div>
</template>
