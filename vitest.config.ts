import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import storybookVite from './.storybook/vite.config'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  resolve: storybookVite.resolve,
  // A host workspace can hoist Storybook and fonts outside this folder.
  server: { fs: { allow: [
    fileURLToPath(new URL('.', import.meta.url)),
    fileURLToPath(new URL('.', import.meta.resolve('@storybook/addon-vitest/package.json'))),
    fileURLToPath(new URL('.', import.meta.resolve('@fontsource-variable/inter/package.json'))),
  ] } },
  define: { __SLANT_STORY_THEME__: JSON.stringify(process.env.SLANT_THEME ?? '') },
  optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client', 'react-dom/server', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-markdown', 'remark-breaks'] },
  test: {
    projects: [{
      extends: true,
      plugins: [storybookTest({ configDir: fileURLToPath(new URL('.storybook', import.meta.url)), tags: { include: ['slant'] } })],
      test: {
        name: 'slant',
        exclude: ['stories/!(slant)/**', 'node_modules/**'],
        browser: { enabled: true, headless: true, provider: playwright(), instances: [{ browser: 'chromium' }] },
      },
    }],
  },
})
