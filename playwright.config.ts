import { defineConfig, devices } from '@playwright/test'

// Backend'in geliştirme ayarları yalnızca 5173'ten gelen isteklere izin verir (CORS).
const PORT = process.env.E2E_REAL_API ? 5173 : 4173

/**
 * Varsayılan olarak sahte API kullanılır; backend gerekmez.
 * Çalışan gerçek backend ile denemek için: E2E_REAL_API=1 npm run test:e2e
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'masaustu', use: devices['Desktop Chrome'] },
    { name: 'android', use: devices['Pixel 7'] },
    { name: 'iphone', use: devices['iPhone 13'] },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --host localhost --port ${PORT} --strictPort`,
    env: { VITE_API_BASE_URL: 'http://localhost:8000/api/v1' },
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
})
