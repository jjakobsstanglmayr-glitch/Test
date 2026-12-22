import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

// HTTPS ist Standard: iPads geben den Neigungssensor nur über HTTPS frei.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'http' ? [] : [basicSsl({ name: 'rennspiel', certDir: '.cert', ttlDays: 365 })],
  preview: { allowedHosts: true },
  server: { allowedHosts: true },
  build: { chunkSizeWarningLimit: 1200, target: 'es2022' },
}));
