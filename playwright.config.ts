import { defineConfig, devices } from '@playwright/test'

const address = 'http://localhost:4173'

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: address },
  // The phone and tablet the app is made for.
  projects: [
    { name: 'phone', use: { ...devices['iPhone 15'] } },
    {
      // Galaxy Tab S9 FE, which has no ready-made description.
      name: 'tablet',
      use: {
        ...devices['Galaxy Tab S9'],
        viewport: { width: 720, height: 1152 },
        deviceScaleFactor: 2,
      },
    },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: address,
    reuseExistingServer: false,
  },
})
