import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  plugins: [react()],
  resolve: {
    alias: {
      '@screens': path.resolve(__dirname, 'screens'),
      '@components': path.resolve(__dirname, 'components'),
      '@navigation': path.resolve(__dirname, 'navigation'),
      '@services': path.resolve(__dirname, 'services'),
      '@api': path.resolve(__dirname, 'api'),
      '@models': path.resolve(__dirname, 'models'),
      '@hooks': path.resolve(__dirname, 'hooks'),
      '@assets': path.resolve(__dirname, 'assets'),
      '@utils': path.resolve(__dirname, 'utils'),
    },
  },
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        bypass(req) {
          if (req.url && /\.(js|jsx|ts|tsx|css|map)(\?|$)/.test(req.url)) {
            return req.url;
          }
        },
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        ws: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
});

