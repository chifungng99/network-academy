import { expect, test } from '@playwright/test';

/** Milestone 3.1: routing through R1 (simulation, router tables, lesson). */

test('the remote-delivery lesson loads with its simulation and knowledge check', async ({ page }) => {
  await page.goto('/learn/05-ethernet-arp/local-vs-remote');
  await expect(page.getByRole('heading', { level: 1, name: 'Local vs remote delivery' })).toBeVisible();
  await expect(page.getByTestId('simulation')).toBeVisible();
  await expect(page.getByTestId('knowledge-check').locator('fieldset')).toHaveCount(11);
});

test('first checkpoint asks what PC-A ARPs for, and the router tables are shown IOS-style', async ({
  page,
}) => {
  await page.goto('/simulations/remote-delivery');
  const sim = page.getByTestId('simulation');
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await expect(sim.getByText('Predict before you see')).toBeVisible();
  await sim.getByRole('button', { name: 'The default gateway configured on PC-A' }).click();
  await expect(sim.getByText('Correct.')).toBeVisible();
  await sim.getByRole('button', { name: 'Show me' }).click();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText('Gateway of last resort is not set')).toBeVisible();
  await expect(sim.getByText('192.168.20.0/24')).toBeVisible();
});

test('what-if: no route → "Destination net unreachable" from R1', async ({ page }) => {
  await page.goto('/simulations/remote-delivery');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('no-route');
  for (;;) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) break;
    await sim.locator('[role="group"] button').first().click();
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(
    sim.locator('pre', { hasText: 'Reply from 192.168.10.1: Destination net unreachable.' }),
  ).toBeVisible();
});
