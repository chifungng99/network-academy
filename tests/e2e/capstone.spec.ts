import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.27: Module 23 — the enterprise reference design, verified against its policy. */

async function answerAll(sim: Locator, answers: string[], max = 5) {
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

test('enterprise reference: the design passes its tests; without NAT for guests, the ISP drops the reply', async ({
  page,
}) => {
  await page.goto('/simulations/enterprise-reference');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'Gi0/0.30 — back down the same trunk, tagged VLAN 30',
    'GUEST-IN denies it, and R1 sends back “administratively prohibited”',
    '203.0.113.2 — R1’s outside address',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText(/deny ip 192\.168\.20\.0 0\.0\.0\.255 192\.168\.0\.0/).first()).toBeVisible();

  await sim.getByLabel('What if…').selectOption('nat-missing-guests');
  await answerAll(sim, ['Gi0/0.30 — back down the same trunk, tagged VLAN 30']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
});
