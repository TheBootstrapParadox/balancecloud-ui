import { ref } from 'vue';

export type DarkMode = boolean | 'auto';

const query = () => window.matchMedia('(prefers-color-scheme: dark)');
let mode: DarkMode = false;
let listening = false;
const isActive = ref(false);

function apply() {
  isActive.value = mode === 'auto' ? query().matches : mode;
  document.documentElement.classList.toggle('app-dark', isActive.value);
}

export const Dark = {
  get isActive() {
    return isActive.value;
  },
  set(value: DarkMode) {
    mode = value;
    if (value === 'auto' && !listening) {
      query().addEventListener('change', apply);
      listening = true;
    }
    apply();
  }
};
