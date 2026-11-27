import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const norm = id.replace(/\\/g, '/');
          if (norm.includes('node_modules/react')) return 'vendor-react';
          if (norm.includes('node_modules/lucide-react')) return 'vendor-icons';
          if (norm.includes('/src/components/kit/webgl/')) return 'kit-webgl';
          if (norm.endsWith('/src/components/kit/index.ts')) return undefined;
          if (!norm.includes('?raw') && /\/src\/components\/kit\/(optics|mechanical|arcade)\//.test(norm)) {
            return 'kit-wave7a';
          }
          if (!norm.includes('?raw') && /\/src\/components\/kit\/(creative|nodes|telemetry)\//.test(norm)) {
            return 'kit-wave7b';
          }
          if (!norm.includes('?raw') && /\/src\/components\/kit\/(devtools|commerce|audio|spatial|collab|layouts)\//.test(norm)) {
            return 'kit-wave6';
          }
          if (!norm.includes('?raw') && norm.includes('/src/components/templates/')) {
            return 'templates';
          }
          if (!norm.includes('?raw') && /\/src\/components\/kit\/ai\//.test(norm)) {
            return 'kit-ai';
          }
          if (!norm.includes('?raw') && /\/src\/components\/kit\/(controls|blocks|dataviz)\//.test(norm)) {
            return 'kit-app-ui';
          }
          if (norm.includes('/src/components/kit/') && !norm.includes('?raw')) return 'kit-components';
          if (norm.includes('/src/registry/templatesCatalog')) return 'templates-catalog';
          if (norm.includes('/src/registry/catalogWave8')) return 'catalog-wave8';
          if (/\/src\/registry\/catalogWave7(Optics|Mechanical|Arcade)/.test(norm)) return 'catalog-wave7a';
          if (/\/src\/registry\/catalogWave7(Creative|Nodes|Telemetry)/.test(norm)) return 'catalog-wave7b';
          if (norm.includes('/src/registry/catalogWave6')) return 'catalog-wave6';
          if (norm.includes('/src/registry/catalogWave5')) return 'catalog-wave5';
          if (norm.includes('/src/registry/catalogWave4')) return 'catalog-wave4';
          if (norm.includes('/src/registry/catalogWave3')) return 'catalog-wave3';
          if (norm.includes('/src/registry/')) return 'catalog-core';
          return undefined;
        },
      },
    },
  },
});
