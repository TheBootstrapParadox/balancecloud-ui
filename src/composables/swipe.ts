import type { Directive } from 'vue';

export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

type Handler = (direction: SwipeDirection) => void;
type SwipeElement = HTMLElement & { swipeCleanup?: () => void };

const DISTANCE = 50;

/** v-swipe="handler": calls the handler with the direction of a touch or mouse swipe. */
const swipe: Directive<SwipeElement, Handler> = {
  mounted(el, { value }) {
    let start: { x: number; y: number } | null = null;
    const finish = (x: number, y: number) => {
      if (!start) return;
      const dx = x - start.x;
      const dy = y - start.y;
      start = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < DISTANCE) return;
      if (Math.abs(dx) > Math.abs(dy)) value(dx < 0 ? 'left' : 'right');
      else value(dy < 0 ? 'up' : 'down');
    };
    const touchStart = (e: TouchEvent) => {
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const touchEnd = (e: TouchEvent) => finish(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    const mouseUp = (e: MouseEvent) => {
      document.removeEventListener('mouseup', mouseUp);
      finish(e.clientX, e.clientY);
    };
    const mouseDown = (e: MouseEvent) => {
      start = { x: e.clientX, y: e.clientY };
      document.addEventListener('mouseup', mouseUp);
    };
    el.addEventListener('touchstart', touchStart, { passive: true });
    el.addEventListener('touchend', touchEnd);
    el.addEventListener('mousedown', mouseDown);
    el.swipeCleanup = () => {
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchend', touchEnd);
      el.removeEventListener('mousedown', mouseDown);
      document.removeEventListener('mouseup', mouseUp);
    };
  },
  unmounted(el) {
    el.swipeCleanup?.();
  }
};

export default swipe;
