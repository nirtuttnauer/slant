import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Library build: one ESM entry plus one stylesheet (src/bundle.ts adds it). React stays external.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: 'dist', emptyOutDir: true, copyPublicDir: false, sourcemap: true, target: 'es2022',
    lib: { entry: 'src/bundle.ts', formats: ['es'], fileName: 'index', cssFileName: 'slant' },
    rollupOptions: { external: [/^react(\/|$)/, /^react-dom(\/|$)/] },
  },
})
