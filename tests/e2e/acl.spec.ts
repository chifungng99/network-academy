import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.15: Module 15 part 1 — IOS access lists. */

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

test('ACLs: first match and hit counts, then a shadowed rule', async ({ page }) => {
  await page.goto('/simulations/acl-filtering');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['Line 10 matches: denied', 'Yes — line 20 permits it']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText(/Extended IP access list GUEST-IN/)).toBeVisible();
  await expect(
    sim.getByText(/10 deny ip 192\.168\.20\.0 0\.0\.0\.255 192\.168\.30\.0 0\.0\.0\.255 \(2 matches\)/),
  ).toBeVisible();
  await expect(sim.getByText('Gi0/1: inbound GUEST-IN')).toBeVisible();
  await sim.getByLabel('What if…').selectOption('wrong-order');
  await answerAll(sim, ['None']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText(/10 permit ip any any \(7 matches\)/)).toBeVisible();
});
