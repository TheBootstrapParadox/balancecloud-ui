import { defineStore } from 'pinia';

export const useKeyeventsStore = defineStore('keyevents', {
  state: () => ({
    items: [] as KeyboardEvent[]
  }),

  getters: {
    keyEvents: (state) => state.items,
    latestKey: (state) => state.items[0]
  },

  actions: {
    addKeyEvent(keyEvent: KeyboardEvent) {
      if (['control', 'meta', 'shift', 'alt'].includes(keyEvent.key)) {
        return;
      }
      this.items.unshift(keyEvent);
      this.items = this.items.slice(0, 5);
    }
  }
});
