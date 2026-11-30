import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.8: HSRP failover, show standby brief, and the new Module 10 lessons. */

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

test('HSRP: election, virtual MAC, failover and show standby brief', async ({ page }) => {
  await page.goto('/simulations/hsrp-failover');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'R1 (priority 110)',
    'The virtual MAC 0000.0c07.ac01',
    'When its hold timer expires — 10 s after R1’s last Hello',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R2' }).click();
  await expect(sim.getByRole('row', { name: /Gi0\/0 1 100 Active local/ })).toBeVisible();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Request timed out.')).toBeVisible();
});

test('the BGP lesson renders and its knowledge check is present', async ({ page }) => {
  await page.goto('/learn/10-dynamic-routing/bgp');
  await expect(page.getByRole('heading', { name: 'BGP fundamentals', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Check your understanding' })).toBeVisible();
});
