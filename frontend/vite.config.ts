/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const backend = `http://127.0.0.1:${process.env.TRACE_PORT ?? '8081'}`;
const base = '/practice';
const backendPaths = Object.fromEntries(
  ['/api', '/oauth2', '/login/oauth2', '/logout'].map((path) => [base + path, { target: backend, changeOrigin: false, xfwd: true }]),
);

export default defineConfig({
  base: `${base}/`,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@viz': fileURLToPath(new URL('./src/viz/index.ts', import.meta.url)) },
  },
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: backendPaths,
  },
  build: {
    chunkSizeWarningLimit: 4000,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
