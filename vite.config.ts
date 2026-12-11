import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_BASE permite publicar en un subdirectorio (ej. GitHub Pages: /cabb-web/).
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE ?? '/',
});
