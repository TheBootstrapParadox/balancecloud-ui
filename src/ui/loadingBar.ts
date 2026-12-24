import { ref } from 'vue';

/** Requests in flight. The bar shows while there is at least one. */
export const loading = ref(0);

export const LoadingBar = {
  start() {
    loading.value += 1;
  },
  stop() {
    loading.value = Math.max(0, loading.value - 1);
  }
};
