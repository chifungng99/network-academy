import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.7: OSPF — DR election, equal-cost paths, show ip ospf, link failure. */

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

const ANSWERS = [
  'R3 (router ID 10.255.0.3)',
  'Two — via R2 and via R3, equal cost',
  'Milliseconds — the link-down is seen at once and flooded',
];

test('OSPF: DR election, equal-cost paths and the OSPF tables', async ({ page }) => {
  await page.goto('/simulations/ospf-spf');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ANSWERS);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(sim.getByRole('row', { name: /Hello Packet/ }).first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText('FULL/DR')).toBeVisible();
  await expect(sim.getByText('FULL/BDR')).toBeVisible();
  await expect(sim.getByText('[110/3] via 10.0.0.3, Gi0/1').first()).toBeVisible();
});

test('OSPF link failure: R1 reroutes and the second ping works', async ({ page }) => {
  await page.goto('/simulations/ospf-spf');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('link-fail');
  await answerAll(sim, ANSWERS);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Reply from 192.168.40.10: bytes=32 time<1ms TTL=125')).toHaveCount(2);
});
