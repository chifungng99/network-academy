import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.11: Module 12 — DHCP through a relay, APIPA, rogue DHCP and snooping. */

async function answerAll(sim: Locator, answers: string[], max = 6) {
  for (let i = 0; i < max; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) return;
    const group = sim.locator('[role="group"]');
    let clicked = false;
    for (const a of answers) {
      const b = group.getByRole('button', { name: a, exact: true });
      if (await b.count()) {
        await b.click();
        clicked = true;
        break;
      }
    }
    expect(clicked).toBe(true);
    await expect(sim.getByText('Correct.')).toBeVisible();
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
}

test('DHCP DORA: relay, lease and ipconfig', async ({ page }) => {
  await page.goto('/simulations/dhcp-dora');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'To 255.255.255.255, from 0.0.0.0 — a broadcast',
    'The relay puts its own interface address (giaddr) in the message',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(sim.getByRole('row', { name: /DHCP Ack/ }).first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.locator('dd', { hasText: /^192\.168\.10\.100$/ })).toBeVisible();
  await expect(sim.getByText(/lease from 10\.0\.50\.10/)).toBeVisible();
  await sim.getByRole('tab', { name: 'DHCP1' }).click();
  await expect(sim.getByRole('cell', { name: 'Active' })).toBeVisible();
});

test('rogue DHCP: snooping protects the client', async ({ page }) => {
  await page.goto('/simulations/rogue-dhcp');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['ROGUE’s — it arrived first']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.locator('dd', { hasText: /^192\.168\.10\.66$/ }).first()).toBeVisible();
  await sim.getByLabel('What if…').selectOption('snooping');
  await answerAll(sim, ['SW1 drops it']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.locator('dd', { hasText: /^192\.168\.10\.1$/ })).toBeVisible();
});
