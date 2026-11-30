import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.26: Module 22 — help-desk tickets diagnosed from the trace. */

async function answerAll(sim: Locator, answers: string[], max = 4) {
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

test('tickets: the baseline works; a wrong gateway and an ACL are diagnosed from the evidence', async ({
  page,
}) => {
  await page.goto('/simulations/troubleshooting-tickets');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['To its default gateway, R1 (192.168.10.1)']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();

  await sim.getByLabel('What if…').selectOption('ticket-1');
  await answerAll(sim, ['PC-A’s default gateway is wrong']);
  await expect(sim.getByText('Cause: wrong default gateway').first()).toBeVisible();

  await sim.getByLabel('What if…').selectOption('ticket-3');
  await answerAll(sim, ['An access list on R1 blocks the traffic']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText(/administratively prohibited/).first()).toBeVisible();
});
