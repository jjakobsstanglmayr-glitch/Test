import { defineConfig } from 'vite';
import { kiServer } from './server/ki.ts';

export default defineConfig({
  base: './',
  plugins: [kiServer()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
