import { expect, test, type Page } from '@playwright/test';

/**
 * Milestone 7.2: the app works when served like GitHub Pages, from a sub-path with a 404.html
 * fallback. URLs here are relative (no leading slash), so they resolve under the base path.
 */

/** Every request the page makes for its own files must succeed (the deep-link document itself is
 * expected to come back as 404.html, which is how Pages serves the app on deep links). */
function watchAssets(page: Page) {
  const failures: string[] = [];
  page.on('response', (r) => {
    const req = r.request();
    if (req.resourceType() !== 'document' && r.status() >= 400) failures.push(`${r.status()} ${r.url()}`);
  });
  page.on('pageerror', (e) => failures.push(`page error: ${e.message}`));
  return failures;
}

test('the home page loads under the base path, with every asset', async ({ page }) => {
  const failures = watchAssets(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /^\/network-academy\//);
  expect(failures).toEqual([]);
});

test('a deep link loads through the 404 fallback, and reloading keeps it', async ({ page }) => {
  const failures = watchAssets(page);
  const response = await page.goto('./learn/05-ethernet-arp/arp');
  expect(response?.status()).toBe(404); // Pages serves 404.html; the app takes it from there.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ARP');
  await expect(page).toHaveURL(/\/network-academy\/learn\/05-ethernet-arp\/arp$/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ARP');
  expect(failures).toEqual([]);
});

test('in-app links keep the base path, and on-demand code loads', async ({ page }) => {
  const failures = watchAssets(page);
  await page.goto('./certification');
  await expect(page.getByRole('heading', { level: 1, name: 'Certification' })).toBeVisible();
  // The readiness panel needs the question banks, which load on demand.
  await expect(page.getByRole('region', { name: 'Readiness' })).toBeVisible();
  await page
    .getByRole('link', { name: /Take a mock exam/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/network-academy\/practice\/mock\/ccna2$/);
  await page.goto('./simulations/arp-local');
  await expect(page.getByTestId('simulation')).toBeVisible();
  expect(failures).toEqual([]);
});

test('an unknown path shows the app’s own not-found page', async ({ page }) => {
  await page.goto('./no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('That page doesn’t exist');
});
