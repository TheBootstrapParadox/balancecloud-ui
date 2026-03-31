import { defineConfig } from 'vite';
import getVendorChunkName from './lib/vendor-chunks';

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: getVendorChunkName
      }
    }
  }
});
