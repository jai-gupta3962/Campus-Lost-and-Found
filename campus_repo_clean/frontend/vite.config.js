import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
      '/api/items': {
        target: 'http://localhost:5002',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5002',
        changeOrigin: true,
      },
      '/api/claims': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/reports': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
      '/api/admin': {
        target: 'http://localhost:5003',
        changeOrigin: true,
      },
    },
  },
});

