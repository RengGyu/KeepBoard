// Builds a single-file KeepBoard bundle whose server runs in the browser (see README.md).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
const shim = name => fileURLToPath(new URL(`./shims/${name}`, import.meta.url));
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: './',
  plugins: [react()],
  publicDir: false,
  resolve: { alias: [
    { find: /^node:fs\/promises$/, replacement: shim('fs.js') },
    { find: /^node:fs$/, replacement: shim('fs.js') },
    { find: /^node:path$/, replacement: shim('path.js') },
    { find: /^node:crypto$/, replacement: shim('crypto.js') },
    { find: /^node:util$/, replacement: shim('util.js') },
    { find: /^node:url$/, replacement: shim('url.js') },
    { find: /^express$/, replacement: shim('express.js') },
    { find: /^vite$/, replacement: shim('vite.js') },
  ] },
  build: { outDir: process.env.PREVIEW_OUT_DIR || 'dist', emptyOutDir: true, target: 'es2022', cssCodeSplit: false, assetsInlineLimit: 0, modulePreload: false, rollupOptions: { output: { inlineDynamicImports: true } } },
});
