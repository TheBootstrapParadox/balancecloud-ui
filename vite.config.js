import { defineConfig } from 'vite';
import vendorChunks from './lib/vendor-chunks.cjs';

const { getVendorChunkName } = vendorChunks;

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: getVendorChunkName
      }
    }
  }
});
