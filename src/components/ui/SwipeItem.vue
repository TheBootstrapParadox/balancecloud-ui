<script setup lang="ts">
// A row that can be dragged to either side to act on it, by touch or mouse.
// @left fires for the action revealed on the left (a drag to the right), and @right for the other.
import { onBeforeUnmount, ref, useSlots } from 'vue';

defineProps<{ leftColor?: string; rightColor?: string }>();

const emit = defineEmits<{
  left: [details: { reset: () => void }];
  right: [details: { reset: () => void }];
}>();

const slots = useSlots();
const TRIGGER = 90;
const SLOP = 10;

const offset = ref(0);
const dragging = ref(false);
let start: { x: number; y: number } | null = null;
let swiped = false;
let timer: ReturnType<typeof setTimeout> = null;

const reset = () => {
  offset.value = 0;
};

const point = (e: MouseEvent | TouchEvent) => ('touches' in e
  ? (e.touches[0] ?? e.changedTouches[0])
  : e);

function begin(e: MouseEvent | TouchEvent) {
  const { clientX, clientY } = point(e);
  start = { x: clientX, y: clientY };
  swiped = false;
}

function move(e: MouseEvent | TouchEvent) {
  if (!start) return;
  const { clientX, clientY } = point(e);
  const dx = clientX - start.x;
  const dy = clientY - start.y;
  if (!dragging.value) {
    if (Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx)) {
      start = null; // the user is scrolling
      return;
    }
    if (Math.abs(dx) < SLOP) return;
    dragging.value = true;
    swiped = true;
  }
  if (e.cancelable) e.preventDefault();
  if (dx > 0) offset.value = slots.left ? dx : 0;
  else offset.value = slots.right ? dx : 0;
}

function end() {
  start = null;
  if (!dragging.value) return;
  dragging.value = false;
  const side = offset.value > 0 ? 'left' : 'right';
  if (Math.abs(offset.value) < TRIGGER) {
    reset();
    return;
  }
  offset.value = offset.value > 0 ? window.innerWidth : -window.innerWidth;
  timer = setTimeout(() => {
    if (side === 'left') emit('left', { reset });
    else emit('right', { reset });
  }, 230);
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

// The click that ends a drag is not a tap on the row.
function onClick(e: Event) {
  if (!swiped) return;
  swiped = false;
  e.stopImmediatePropagation();
}

onBeforeUnmount(() => {
  clearTimeout(timer);
  document.removeEventListener('mousemove', move);
  document.removeEventListener('mouseup', mouseEnd);
});
</script>

<template>
  <div
    class="swipe"
    @mousedown="mouseStart"
    @touchstart.passive="begin"
    @touchmove="move"
    @touchend="end"
    @touchcancel="end"
    @click.capture="onClick"
  >
    <div v-if="$slots.left && offset > 0" class="swipe__action swipe__action--left" :class="`swipe__action--${leftColor}`">
      <slot name="left" />
    </div>
    <div v-if="$slots.right && offset < 0" class="swipe__action swipe__action--right" :class="`swipe__action--${rightColor}`">
      <slot name="right" />
    </div>
    <div class="swipe__content" :class="{ 'swipe__content--dragging': dragging }" :style="offset ? { transform: `translateX(${offset}px)` } : undefined">
      <slot />
    </div>
  </div>
</template>
