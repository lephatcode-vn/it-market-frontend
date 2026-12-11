import { defineConfig, devices } from '@playwright/test';

const target = process.env.E2E_TARGET === 'vue' ? 'vue' : 'vanilla';
const port = target === 'vue' ? 4174 : 4173;
const dir = target === 'vue' ? 'vue/dist' : 'vanilla';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'off',
  },
  webServer: {
    command: `node scripts/serve.mjs ${dir} ${port}`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: true,
    timeout: 30000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
