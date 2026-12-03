import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(__dirname, 'frontend'),
  plugins: [react()],
  resolve: {
    alias: {
      '@frontend': path.resolve(__dirname, 'frontend'),
      '@components': path.resolve(__dirname, 'components'),
      '@pages': path.resolve(__dirname, 'pages'),
      '@layouts': path.resolve(__dirname, 'layouts'),
      '@services': path.resolve(__dirname, 'services'),
      '@api': path.resolve(__dirname, 'api'),
      '@hooks': path.resolve(__dirname, 'hooks'),
      '@assets': path.resolve(__dirname, 'assets'),
      '@utils': path.resolve(__dirname, 'utils'),
    },
  },
  server: {
    port: 5175,
    fs: {
      allow: [__dirname],
    },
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
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    emptyOutDir: true,
  },
});

