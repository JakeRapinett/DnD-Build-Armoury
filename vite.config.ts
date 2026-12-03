/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { fs: { allow: ['.'] } }, // lets src import ../shared/taxonomy.json
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
  },
});
