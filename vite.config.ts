/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base: the same build works on GitHub Pages (/patente-b/) and on a local server.
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 8090, strictPort: true },
  // The question bank is one ~2 MB chunk, loaded separately on purpose.
  build: { chunkSizeWarningLimit: 2600 },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
