import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Standalone CDN bundle: one file, auto-initialises from data-* attributes.
// No imports, no runtime dependencies.
export default defineConfig({
  build: {
    target: 'es2019',
    sourcemap: false,
    minify: 'esbuild',
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: resolve(__dirname, 'src/wrappers/auto.ts'),
      name: 'A11yWidget',
      formats: ['iife'],
      fileName: () => 'a11y-widget.iife.js',
    },
    rollupOptions: {
      output: {
        extend: false,
        inlineDynamicImports: true,
      },
    },
  },
});
