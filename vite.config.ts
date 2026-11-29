import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';

/** Keep the Next.js App Router client boundary in the published React entry. */
function useClientDirective(): Plugin {
  return {
    name: 'a11y-widget-use-client',
    generateBundle(_options, bundle) {
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'chunk' && /^react\.(js|cjs)$/.test(fileName)) {
          item.code = `'use client';\n${item.code}`;
        }
      }
    },
  };
}

// Library build: ESM + CJS for the npm package.
// The IIFE/CDN bundle is produced by vite.iife.config.ts (single entry).
export default defineConfig({
  plugins: [useClientDirective()],
  build: {
    target: 'es2020',
    sourcemap: true,
    minify: 'esbuild',
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        react: resolve(__dirname, 'src/wrappers/react.tsx'),
        vue: resolve(__dirname, 'src/wrappers/vue.ts'),
        auto: resolve(__dirname, 'src/wrappers/auto.ts'),
      },
      formats: ['es', 'cjs'],
      fileName: (format, entryName) => (format === 'es' ? `${entryName}.js` : `${entryName}.cjs`),
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'vue'],
      output: {
        exports: 'named',
        globals: { react: 'React', 'react-dom': 'ReactDOM', vue: 'Vue' },
      },
    },
  },
});
