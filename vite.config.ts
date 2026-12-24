import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import manifest from './src/manifest.json' with { type: 'json' };
import pkg from './package.json' with { type: 'json' };

// API=dev|staging|prod picks the API a build talks to. Without it, the dev server
// uses dev and a build uses prod.
function environmentName(serving: boolean) {
  const { API } = process.env;
  if (API === 'dev' || API === 'staging' || API === 'prod') return API;
  return serving ? 'dev' : 'prod';
}

function apiHost(environment: string) {
  if (environment === 'staging') return 'https://staging.balancecloud.app';
  if (environment === 'prod') return 'https://balancecloud.app';
  // Lets the dev API be published on another port, as docker-compose.yml does.
  return process.env.API_HOST_OVERRIDE || 'http://localhost:8000';
}

export default defineConfig(({ command, mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (command === 'build' && !isPreview && !env.VITE_PRIMEUI_LICENSE) {
    throw new Error('VITE_PRIMEUI_LICENSE is not set. A production build needs the PrimeUI license key: put it in .env.local or the environment (see .env.example).');
  }

  const environment = environmentName(command === 'serve' && !isPreview);
  const settings = {
    VITE_VERSION: pkg.version,
    VITE_API_HOST: apiHost(environment),
    VITE_API_URL: '/api/v1',
    VITE_CLIENT_ID: environment === 'dev' ? '2' : '1',
    VITE_CLIENT_SECRET: environment === 'dev'
      ? 'XXSJXO7qhyW9hTAKQl5J8CfiDNWruzHtJyX4SVkU'
      : '2bKBd5mgvKsotLPR6HVuKmW9RGbwgr4TfIAeqH64'
  };

  return {
    define: Object.fromEntries(
      Object.entries(settings).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)])
    ),
    resolve: {
      alias: { src: fileURLToPath(new URL('./src', import.meta.url)) }
    },
    plugins: [
      vue(),
      tailwindcss(),
      VitePWA({
        // The file names of earlier releases, so installed apps update in place.
        filename: 'service-worker.js',
        manifestFilename: 'manifest.json',
        manifest: manifest as never,
        // Registered by src/registerServiceWorker.ts.
        injectRegister: false,
        includeManifestIcons: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          runtimeCaching: [
            {
              urlPattern: /\/api\/v1\//,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-cache',
                expiration: { maxEntries: 100, maxAgeSeconds: 5 * 60 },
                networkTimeoutSeconds: 5
              }
            },
            {
              urlPattern: /\/oauth\/token/,
              handler: 'NetworkOnly'
            }
          ]
        }
      })
    ],
    server: { port: 8080 },
    preview: { port: 8080 },
    build: {
      // The directory the deploy script copies from.
      outDir: 'dist/pwa',
      target: 'es2020'
    }
  };
});
