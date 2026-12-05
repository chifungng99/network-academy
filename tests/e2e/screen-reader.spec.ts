import { expect, test } from '@playwright/test';

/** Milestone 7.2: what a screen reader hears when moving around the app. */

test('each page has its own title, and in-app navigation moves focus to the new page’s heading', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Dashboard · Network Academy');
  // On first load, focus is left alone.
  await expect(page.getByRole('heading', { level: 1 })).not.toBeFocused();

  const openMenu = page.getByRole('button', { name: 'Open menu' });
  if (await openMenu.isVisible()) await openMenu.click();
  await page.getByRole('navigation').getByRole('link', { name: 'Certification' }).first().click();
  await expect(page).toHaveTitle('Certification · Network Academy');
  await expect(page.getByRole('heading', { level: 1, name: 'Certification' })).toBeFocused();
});

test('a lesson’s title follows its heading, and a #section link still lands on the section', async ({
  page,
}) => {
  await page.goto('/learn/05-ethernet-arp/arp');
  await expect(page).toHaveTitle('ARP on a local network · Network Academy');
  await page.goto('/progress#backup');
  await expect(page).toHaveTitle('Progress · Network Academy');
  await expect(page.getByRole('heading', { level: 2, name: 'Backup' })).toBeInViewport();
});

test('after answering a prediction, “Show me” has focus and carries the feedback', async ({ page }) => {
  await page.goto('/simulations/arp-local');
  const sim = page.getByRole('region', { name: /^Simulation: ARP on a local network/ });
  await sim.getByRole('button', { name: /^Play/ }).first().click();
  const options = sim.locator('[role="group"] button');
  await options.first().click();
  const showMe = sim.getByRole('button', { name: 'Show me' });
  await expect(showMe).toBeFocused();
  await expect(showMe).toHaveAccessibleDescription(/^(Correct\.|Not quite\.)/);
});
