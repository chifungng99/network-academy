import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.18: Module 16 part 2 — a site-to-site IPsec VPN. */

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

test('IPsec: IKEv2 brings the tunnel up and the internet sees only ESP; a wrong key fails in IKE_AUTH', async ({
  page,
}) => {
  await page.goto('/simulations/ipsec-tunnel');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['Drops it and starts IKE', '198.51.100.2 → 203.0.113.2 (the gateways)']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(
    sim
      .getByRole('row', { name: /ESP 198\.51\.100\.2 203\.0\.113\.2|198\.51\.100\.2 203\.0\.113\.2 ESP/ })
      .first(),
  ).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R-BR' }).click();
  await expect(sim.getByText('READY (initiator)')).toBeVisible();
  await sim.getByLabel('What if…').selectOption('wrong-key');
  await answerAll(sim, ['IKE_AUTH']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R-BR' }).click();
  await expect(sim.getByText('failed: AUTHENTICATION_FAILED')).toBeVisible();
});
