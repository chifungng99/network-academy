import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.13: Module 14 — static NAT, dynamic NAT from a pool, and PAT. */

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

test('NAT types: the pool runs out, static NAT publishes the server, overload fixes it', async ({ page }) => {
  await page.goto('/simulations/nat-types');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['R1 drops it: no address is free', 'Every port']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByRole('row', { name: /^--- 203\.0\.113\.18 192\.168\.10\.20/ })).toBeVisible();
  await expect(sim.getByText(/dynamic NAT from pool OFFICE/)).toBeVisible();
  await sim.getByLabel('What if…').selectOption('overload');
  await answerAll(sim, ['R1 drops it: no address is free', '203.0.113.17:58832', 'Every port']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(
    sim.getByRole('row', { name: /^tcp 203\.0\.113\.17:54768 192\.168\.10\.30:54768/ }),
  ).toBeVisible();
});
