import { defineConfig, devices } from '@playwright/test';

/**
 * Projects: `desktop` and `mobile` (Chromium) run on every PR (`npm run test:e2e`); `iphone` and
 * `safari` (WebKit) and `firefox` run on release PRs and on demand (the "Other browsers" workflow),
 * and locally with `npm run test:e2e:firefox` and `npm run test:e2e:webkit`.
 *
 * PW_BASE_URL runs the tests against an app that is already being served (no web server is started).
 * `tooling/e2e-webkit.sh` uses it to run WebKit in Playwright's Docker image, for Macs where WebKit
 * won't launch.
 */
const external = process.env.PW_BASE_URL;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: external ?? 'http://localhost:4173',
    trace: 'retain-on-failure',
  },
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    // iPhones and Safari use WebKit; Firefox uses Gecko. Headless WebKit on Linux draws without a GPU
    // and runs the simulations several times slower, so it gets a longer time limit.
    { name: 'iphone', use: { ...devices['iPhone 15'] }, timeout: 90_000 },
    { name: 'safari', use: { ...devices['Desktop Safari'] }, timeout: 90_000 },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
});
