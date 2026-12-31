import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const viteApiUrl = (env.VITE_API_URL || process.env.VITE_API_URL || '').trim();

  if (mode === 'production' && !viteApiUrl) {
    throw new Error(
      '[BUILD ERROR] VITE_API_URL is required for production builds. ' +
        'Set VITE_API_URL to your deployed backend API base URL (e.g., https://your-backend.onrender.com/api/v1).'
    );
  }

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
        },
      },
    },
  };
});
