// README screenshots (docs/screenshots/). Serve a build first, then run this:
//   npm run build && npx vite preview --port 4173 &
//   node tooling/screenshots.mjs [base URL, default http://localhost:4173/]
import { chromium, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = (name) => fileURLToPath(new URL(`../docs/screenshots/${name}.png`, import.meta.url));
const browser = await chromium.launch();

const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await desktop.goto(new URL('simulations/arp-local', base).href);
const sim = desktop.getByRole('region', { name: /^Simulation:/ });
await sim.getByRole('button', { name: /^Play/ }).first().click();
await sim.locator('[role="group"] button').first().waitFor();
await sim.evaluate((el) => el.scrollIntoView({ block: 'start' }));
await desktop.screenshot({ path: out('simulation') });

const fresh = () => browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
const cert = await fresh();
await cert.goto(new URL('certification', base).href);
await cert.getByRole('heading', { level: 1 }).waitFor();
await cert.screenshot({ path: out('certification') });

const home = await fresh();
await home.goto(base);
await home.getByRole('heading', { level: 1 }).waitFor();
await home.screenshot({ path: out('dashboard') });

const phone = await browser.newPage({
  ...devices['iPhone 13'],
  deviceScaleFactor: 2,
  reducedMotion: 'reduce',
});
await phone.goto(new URL('learn/05-ethernet-arp/arp', base).href);
await phone.getByRole('heading', { level: 1 }).waitFor();
await phone.waitForTimeout(500);
await phone.screenshot({ path: out('lesson-phone') });

await browser.close();
console.log('Saved to docs/screenshots/');
