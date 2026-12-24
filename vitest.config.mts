import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

// https://vitejs.dev/config/
export default defineConfig({
  resolve: {
    alias: { src: fileURLToPath(new URL('./src', import.meta.url)) }
  },
  test: {
    environment: 'happy-dom',
    // The mock server sees the requests themselves, so the DOM need not send CORS preflights.
    environmentOptions: {
      happyDOM: { settings: { fetch: { disableSameOriginPolicy: true } } }
    },
    setupFiles: 'test/vitest/setup-file.ts',
    env: {
      VITE_API_HOST: 'http://api.test',
      VITE_API_URL: '/api/v1',
      VITE_CLIENT_ID: '2',
      VITE_CLIENT_SECRET: 'test-secret'
    },
    coverage: {
      provider: 'v8',
      include: ['src/api/**', 'src/stores/**', 'src/services/**'],
      reporter: ['text', 'html']
    },
    include: [
      // Matches vitest tests in any subfolder of 'src' or into 'test/vitest/__tests__'
      // Matches all files with extension 'js', 'jsx', 'ts' and 'tsx'
      'src/**/*.vitest.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}',
      'test/vitest/__tests__/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}',
    ],
  },
  plugins: [vue()]
});
