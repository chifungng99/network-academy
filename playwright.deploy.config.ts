import { defineConfig, devices } from '@playwright/test';

/**
 * Deploy rehearsal (milestone 7.2): builds the app as the GitHub Pages workflow does (served from a
 * sub-path, with index.html copied to 404.html) and runs smoke tests against a server that behaves
 * like Pages (tooling/pages-preview.mjs). Run with `npm run test:deploy`.
 */
const BASE = '/network-academy/';
const PORT = 4175;

export default defineConfig({
  testDir: './tests/deploy',
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}${BASE}`, trace: 'retain-on-failure' },
  webServer: {
    command: `BASE_PATH=${BASE} npx vite build && cp dist/index.html dist/404.html && node tooling/pages-preview.mjs ${PORT} ${BASE}`,
    url: `http://localhost:${PORT}${BASE}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
