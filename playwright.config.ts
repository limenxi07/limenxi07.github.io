import { defineConfig, devices } from '@playwright/test';

// Runs against the built site, so run `npm run build` first.
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4329' },
  webServer: {
    // --ignore-lock keeps the server in the foreground when an AI agent runs the tests.
    command: 'npm run preview -- --port 4329 --ignore-lock',
    url: 'http://localhost:4329',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'phone-360', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 } } },
    { name: 'phone-390', use: { ...devices['Desktop Safari'], viewport: { width: 390, height: 844 } } },
    { name: 'desktop-1440', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
});
