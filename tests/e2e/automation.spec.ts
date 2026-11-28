import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.21: Module 20 — configuration drift and an idempotent playbook. */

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

test('config drift: check, apply, and an idempotent re-run that reverts a hand edit', async ({ page }) => {
  await page.goto('/simulations/config-drift');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'Nothing — the differences are only reported',
    'R1 has no logging host configured',
    'Nothing — R1 already matches, so it reports ok',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'CTRL' }).click();
  await expect(sim.getByText(/R1 +: ok=1 +changed=0/)).toBeVisible();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText(/logging host 10\.0\.99\.50/).first()).toBeVisible();
  await expect(sim.getByText(/transport input ssh$/m).first()).toBeVisible();
});
