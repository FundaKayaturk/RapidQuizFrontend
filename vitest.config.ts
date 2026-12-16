import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      include: ['src/**/*.spec.ts'],
      env: { VITE_API_BASE_URL: 'http://api.test' },
      setupFiles: ['src/__tests__/setup.ts'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
