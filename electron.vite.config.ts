import { resolve } from 'node:path';
import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: { rollupOptions: { input: { index: resolve('app/main/index.ts') } } },
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: { rollupOptions: { input: { index: resolve('app/main/preload.ts') } } },
  },
  renderer: {
    // Electron-Vite defaults to src/renderer. This project keeps renderer
    // source under app/renderer, so point Vite at the actual HTML entry.
    root: resolve('app/renderer'),
    base: './',
    resolve: { alias: { '@renderer': resolve('app/renderer/src') } },
    plugins: [react()],
    build: {
      outDir: resolve('out/renderer'),
      rollupOptions: { input: resolve('app/renderer/index.html') },
    },
  },
});
