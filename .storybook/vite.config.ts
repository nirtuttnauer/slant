import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const source = (file: string) => fileURLToPath(new URL(`../react/${file}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: [
    fileURLToPath(new URL('..', import.meta.url)),
    fileURLToPath(new URL('.', import.meta.resolve('@fontsource-variable/inter/package.json'))),
  ] } },
  resolve: { alias: [
    // The local react/ package is Slant; bare React means the installed runtime.
    { find: /^react$/, replacement: fileURLToPath(import.meta.resolve('react')) },
    { find: /^@tutn\/slant\/styles\.css$/, replacement: source('src/styles/index.css') },
    { find: /^@tutn\/slant$/, replacement: source('src/index.ts') },
  ] },
})
