import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages project site: https://joriankasprzak.github.io/trading-academy/
export default defineConfig({
  base: '/trading-academy/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173 },
});
