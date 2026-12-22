import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Écrit dist/version.json : la page le lit au démarrage pour savoir si elle est périmée.
const versionFile = {
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
  },
};

// `base: './'` permet de servir le build depuis GitHub Pages (sous-dossier) comme depuis Capacitor (file/https local).
export default defineConfig({
  base: './',
  plugins: [versionFile],
  build: { outDir: 'dist', target: 'es2020', chunkSizeWarningLimit: 900 },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
});
