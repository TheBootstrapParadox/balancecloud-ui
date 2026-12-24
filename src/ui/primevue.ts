import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

// The app's green, in the shades PrimeVue expects.
const green = {
  50: '#e7f4e6',
  100: '#c3e3c2',
  200: '#9cd19a',
  300: '#70bd6d',
  400: '#3fa236',
  500: '#0a7f01',
  600: '#097201',
  700: '#076001',
  800: '#064e01',
  900: '#043d00',
  950: '#022600'
};

const preset = definePreset(Aura, {
  semantic: {
    primary: green,
    colorScheme: {
      light: { primary: { color: '{primary.500}' } },
      dark: { primary: { color: '{primary.500}', contrastColor: '#ffffff' } }
    }
  }
});

export default {
  ripple: true,
  // A missing or invalid key shows a notice in the running app; production builds require it.
  license: import.meta.env.VITE_PRIMEUI_LICENSE as string,
  theme: {
    preset,
    options: {
      darkModeSelector: '.app-dark',
      cssLayer: { name: 'primevue', order: 'theme, base, primevue, components, utilities' }
    }
  }
};
