import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Localhost-only (no Network URLs) and never silently jump to 5174.
    host: '127.0.0.1',
    strictPort: true,
    proxy: {
      // Keeps same-origin requests simple during local development.
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/ws': {
        target: 'http://localhost:5000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
