import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const backendPort = process.env.RESCUEROUTE_BACKEND_PORT ?? '8000';

export default defineConfig({
  plugins: [tailwindcss()],
  build: { rollupOptions: { input: { geo: 'index.html', legacy: 'legacy.html' } } },
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api/geo/ws': { target: `ws://127.0.0.1:${backendPort}`, ws: true },
      '/api': { target: `http://127.0.0.1:${backendPort}` },
      '/ws': { target: `ws://127.0.0.1:${backendPort}`, ws: true },
    },
  },
});
