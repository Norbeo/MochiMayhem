import { defineConfig } from 'vite';

// `base: './'` permet de servir le build depuis GitHub Pages (sous-dossier) comme depuis Capacitor (file/https local).
export default defineConfig({
  base: './',
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 900 },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
});
