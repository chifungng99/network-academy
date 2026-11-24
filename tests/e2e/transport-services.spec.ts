import { expect, test, type Locator } from '@playwright/test';

/** Milestone 3.3: TCP, DNS and NAT simulations. */

async function answerAll(sim: Locator, answers: string[]) {
  for (let i = 0; i < 8; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) return;
    const group = sim.locator('[role="group"]');
    let clicked = false;
    for (const a of answers) {
      const b = group.getByRole('button', { name: a });
      if (await b.count()) {
        await b.first().click();
        clicked = true;
        break;
      }
    }
    if (!clicked) await group.getByRole('button').first().click();
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
}

test('TCP simulation: predictions, completion and an HTTP dissection', async ({ page }) => {
  await page.goto('/simulations/tcp-handshake');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['Ack=1', 'Ack = 1 + the request', 'PC-A — the side that closed first']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim
    .getByRole('row', { name: /GET \/ HTTP\/1\.1/ })
    .first()
    .click();
  await expect(sim.getByText('Hypertext Transfer Protocol')).toBeVisible();
  await expect(sim.getByText('Transmission Control Protocol')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('TIME_WAIT')).toBeVisible();
});

test('DNS simulation: the root answers with a referral', async ({ page }) => {
  await page.goto('/simulations/dns-resolution');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'A referral to the .com name servers',
    'No — RES1 queries iteratively',
    'No — RES1 is not authoritative',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'RES1' }).click();
  await expect(sim.getByText('a.gtld-servers.net').first()).toBeVisible();
});

test('NAT simulation: the port-forward what-if exposes PC-B', async ({ page }) => {
  await page.goto('/simulations/nat-pat');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('port-forward');
  await answerAll(sim, []);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'EXT1' }).click();
  await expect(sim.locator('pre', { hasText: 'TCP connect to 203.0.113.2:3389 succeeded' })).toBeVisible();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText('203.0.113.2:3389')).toBeVisible();
});

test('simulations index lists the new simulations', async ({ page }) => {
  await page.goto('/simulations');
  for (const t of [
    'A TCP connection, start to finish',
    'DNS resolution, from the root down',
    'NAT and PAT: many private hosts, one public address',
  ]) {
    await expect(page.getByRole('link', { name: new RegExp(t) })).toBeVisible();
  }
});
