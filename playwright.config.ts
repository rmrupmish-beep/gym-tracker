import { defineConfig, devices } from '@playwright/test'

// Full iPhone 13 Pro screen, as when opened from the Home Screen. (The built-in
// profile is shorter because it leaves room for Safari's toolbars.)
const iPhone = {
  ...devices['iPhone 13 Pro'],
  viewport: { width: 390, height: 844 },
}

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/gym-tracker/',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'webkit', use: { ...iPhone, browserName: 'webkit' } },
    { name: 'chromium', use: { ...iPhone, browserName: 'chromium' } },
  ],
  // Tests run against the built app (`npm run test:e2e` builds it first).
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173/gym-tracker/',
    reuseExistingServer: false,
  },
})
