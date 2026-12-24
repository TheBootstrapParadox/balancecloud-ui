import { reactive } from 'vue';

// The breakpoints the layout is designed around (also set for Tailwind in css/app.css).
const sizes = {
  sm: 600, md: 1024, lg: 1440, xl: 1920
};

export const Screen = reactive({
  width: 0,
  height: 0,
  name: 'xs',
  sizes,
  gt: {
    xs: false, sm: false, md: false
  },
  lt: { sm: true, md: true }
});

export function updateScreen() {
  const { innerWidth: width, innerHeight: height } = window;
  Screen.width = width;
  Screen.height = height;
  Screen.gt.xs = width >= sizes.sm;
  Screen.gt.sm = width >= sizes.md;
  Screen.gt.md = width >= sizes.lg;
  Screen.lt.sm = width < sizes.sm;
  Screen.lt.md = width < sizes.md;
  if (width >= sizes.xl) Screen.name = 'xl';
  else if (width >= sizes.lg) Screen.name = 'lg';
  else if (width >= sizes.md) Screen.name = 'md';
  else if (width >= sizes.sm) Screen.name = 'sm';
  else Screen.name = 'xs';
}

if (typeof window !== 'undefined') {
  updateScreen();
  window.addEventListener('resize', updateScreen);
}
