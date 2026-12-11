import { expect, test } from '@playwright/test';

/** A soft glow around the content area after in-app navigation, so the eye knows where to look. */
test('changing page flashes the content area once; the first load does not', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await expect(page.getByTestId('page-flash')).toHaveCount(0);

  const openMenu = page.getByRole('button', { name: 'Open menu' });
  if (await openMenu.isVisible()) await openMenu.click();
  await page.getByRole('navigation').getByRole('link', { name: 'Learn' }).first().click();
  const flash = page.getByTestId('page-flash');
  await expect(flash).toBeAttached();
  // Decorative: hidden from screen readers, and never in the way of a click.
  await expect(flash).toHaveAttribute('aria-hidden', 'true');
  await expect(flash).toHaveCSS('pointer-events', 'none');
  if (process.env.FLASH_SHOT) {
    await page.waitForTimeout(280);
    await page.screenshot({ path: process.env.FLASH_SHOT });
  }
  await expect(flash).toHaveCount(0, { timeout: 3000 });
});

test('simulations start at 1×, the calm pace, with nothing above 1.5×', async ({ page }) => {
  await page.goto('/simulations/arp-local');
  await expect(page.getByLabel('Speed', { exact: true }).first()).toHaveValue('1');
  const options = await page.getByLabel('Speed', { exact: true }).first().locator('option').allTextContents();
  expect(options).toEqual(['0.5×', '0.75×', '1×', '1.5×']);
});
