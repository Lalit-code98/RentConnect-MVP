import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@firebase/firestore') || id.includes('firebase/firestore')) {
              return 'vendor-firebase-firestore';
            }
            if (id.includes('@firebase/auth') || id.includes('firebase/auth')) {
              return 'vendor-firebase-auth';
            }
            if (id.includes('@firebase/storage') || id.includes('firebase/storage')) {
              return 'vendor-firebase-storage';
            }
            if (id.includes('firebase')) {
              return 'vendor-firebase-core';
            }
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'vendor-react';
            }
          }
          if (id.includes('/src/i18n/')) {
            if (
              id.endsWith('/hi.js') ||
              id.endsWith('/bn.js') ||
              id.endsWith('/te.js') ||
              id.endsWith('/mr.js') ||
              id.endsWith('/ta.js')
            ) {
              return 'i18n-pack-a';
            }
            if (
              id.endsWith('/gu.js') ||
              id.endsWith('/kn.js') ||
              id.endsWith('/ml.js') ||
              id.endsWith('/pa.js') ||
              id.endsWith('/ur.js')
            ) {
              return 'i18n-pack-b';
            }
            return 'i18n-core';
          }
          return undefined;
        },
      },
    },
  },
});
