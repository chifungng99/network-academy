import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.16: Module 15 part 2 — stateful inspection vs stateless ACLs. */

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

test('stateful firewall: sessions let replies back in; a stateless ACL breaks browsing', async ({ page }) => {
  await page.goto('/simulations/stateful-vs-stateless');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['Yes — it matches a session PC-A opened', 'Drops it: no policy for that zone pair']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'FW1' }).click();
  await expect(
    sim.getByRole('row', { name: /^tcp 192\.168\.10\.10:50010 198\.51\.100\.80:80 INSIDE → OUTSIDE/ }),
  ).toBeVisible();
  await expect(sim.getByText('Gi0/0: INSIDE · Gi0/1: DMZ · Gi0/2: OUTSIDE')).toBeVisible();
  await sim.getByLabel('What if…').selectOption('acl-only');
  await answerAll(sim, ['Denied by the implicit deny']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText(/Request timed out\./).first()).toBeVisible();
});
