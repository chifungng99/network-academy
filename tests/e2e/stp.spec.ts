import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.4: spanning tree and EtherChannel — storm, root election, guards, EtherChannel lab. */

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

test('root election: predictions, BPDUs and show spanning-tree', async ({ page }) => {
  await page.goto('/simulations/root-election');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['SW3', 'SW2 Gi1/0/23 (towards SW1)', 'SW2 discards it']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(
    sim.getByRole('row', { name: /Conf\. Root = 32768\/1\/00:0a:41:33:00:01/ }).first(),
  ).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SW2' }).click();
  await expect(sim.getByRole('row', { name: /Gi1\/0\/23 Altn BLK/ })).toBeVisible();
  await expect(sim.getByText(/Spanning tree enabled protocol ieee/)).toBeVisible();
});

test('BPDU guard what-if err-disables the port the lab switch is plugged into', async ({ page }) => {
  await page.goto('/simulations/root-election');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('bpdu-guard');
  await answerAll(sim, ['SW3', 'SW2 Gi1/0/23 (towards SW1)', 'SW2 discards it']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SW2' }).click();
  await expect(sim.getByText('err-disabled').first()).toBeVisible();
});

test('broadcast storm: the loop never ends', async ({ page }) => {
  await page.goto('/simulations/broadcast-storm');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'The entry moves to Gi0/2',
    'Floods it again — there is nothing to tell it the frame is old',
  ]);
  await expect(sim.getByText(/Simulation stopped after 150 steps/).first()).toBeVisible();
});

test('EtherChannel lab: negotiation and load balancing', async ({ page }) => {
  await page.goto('/learn/08-stp-lag/etherchannel');
  const lab = page.getByTestId('etherchannel-lab');
  await expect(lab.getByRole('status')).toContainText('Port-channel 1 forms (LACP)');
  await lab.getByLabel('SW1: channel-group 1 mode').selectOption('passive');
  await expect(lab.getByRole('status')).toContainText('No bundle');
  await expect(lab.getByText('10 flows')).toBeVisible();
  await lab.getByLabel('port-channel load-balance').selectOption('src-dst-ip');
  await expect(lab.getByText('10 flows')).toHaveCount(0);
});
