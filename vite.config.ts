import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Chemins relatifs : nécessaire pour charger l'application depuis file:// (Electron).
  base: './',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 3000, strictPort: true, allowedHosts: ['4rmy59dazs-3000.agent37.app', 'pv-90cab4dbb79f-a37l-de62f315-689e-4d70-a590-7fb52b92c5b2.freebuff.site'] },
  build: { chunkSizeWarningLimit: 1600 },
});
