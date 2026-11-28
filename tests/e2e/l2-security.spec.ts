import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.17: Module 16 part 1 — ARP spoofing and Dynamic ARP Inspection. */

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

test('ARP spoofing poisons the victim; DAI stops it', async ({ page }) => {
  await page.goto('/simulations/arp-spoofing');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'Overwrites its entry with MALLORY’s MAC',
    'MALLORY’s — that’s what its ARP cache says the gateway is',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SW1' }).click();
  await expect(sim.getByRole('row', { name: /^192\.168\.10\.101 .*Gi1\/0\/2/ })).toBeVisible();
  await sim.getByRole('tab', { name: 'PC-V' }).click();
  await expect(
    sim.getByRole('row', { name: '192.168.10.1 00-1a-a0-66-00-0e dynamic', exact: true }),
  ).toBeVisible();
  await sim.getByLabel('What if…').selectOption('dai');
  await answerAll(sim, ['SW1 drops it: the IP/MAC pair doesn’t match a binding']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-V' }).click();
  await expect(
    sim.getByRole('row', { name: '192.168.10.1 00-1e-7a-a1-00-00 dynamic', exact: true }),
  ).toBeVisible();
});
