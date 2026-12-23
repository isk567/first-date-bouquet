import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base ensures assets load seamlessly on any GitHub Pages repo path or custom domain
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
