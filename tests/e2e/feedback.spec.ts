import { expect, test } from '@playwright/test';

/** Redesign R5: feedback settings and guided mode. */

test('sound effects and read aloud are off by default, toggle, and persist', async ({ page }) => {
  await page.goto('/');
  const openMenu = async () => {
    const menu = page.getByRole('button', { name: 'Open menu' });
    if (await menu.isVisible()) await menu.click();
  };
  await openMenu();
  const sound = page.getByRole('button', { name: /Sound effects/ });
  const read = page.getByRole('button', { name: /Read aloud/ });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(read).toHaveAttribute('aria-pressed', 'false');
  await sound.click();
  await read.click();
  await page.reload();
  await openMenu();
  await expect(page.getByRole('button', { name: /Sound effects/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /Read aloud/ })).toHaveAttribute('aria-pressed', 'true');
});

test('guided mode plays the key moments and moves on by itself', async ({ page }) => {
  await page.goto('/simulations/arp-local');
  const sim = page.getByTestId('simulation');
  await sim.getByRole('button', { name: 'Guided' }).click();
  await expect(sim.getByRole('button', { name: 'Guided' })).toHaveAttribute('aria-pressed', 'true');
  await expect(sim.getByLabel('Key moments only')).toBeChecked();
  await expect(sim.getByText(/^Step 1 of \d+$/)).toBeVisible();
  // It holds on the first narrated moment for its reading time, then continues without a click.
  await expect(sim.getByText(/^Step (?:[2-9]|\d{2}) of \d+$/)).toBeVisible({ timeout: 20_000 });
});
