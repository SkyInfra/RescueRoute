import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const backendPort = process.env.RESCUEROUTE_BACKEND_PORT ?? '8000';

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': { target: `http://127.0.0.1:${backendPort}` },
      '/ws': { target: `ws://127.0.0.1:${backendPort}`, ws: true },
    },
  },
});
