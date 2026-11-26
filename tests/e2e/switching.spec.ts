import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.3: switching & VLANs — trunk tagging, port security, the Switch Lab. */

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

test('trunk tagging: predictions, completion, and trunk tables', async ({ page }) => {
  await page.goto('/simulations/trunk-tagging');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'Only ports that carry VLAN 10: the two trunks',
    'An 802.1Q tag with VLAN ID 10',
    'No — different VLANs are different subnets, so it must be routed',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Reply from 192.168.20.12: bytes=32 time<1ms TTL=127').first()).toBeVisible();
  await sim.getByRole('tab', { name: 'SW1' }).click();
  await expect(sim.getByRole('row', { name: /Gi1\/0\/23.*802\.1q/ }).first()).toBeVisible();
});

test('VLAN hopping what-if shows a double-tagged frame', async ({ page }) => {
  await page.goto('/simulations/trunk-tagging');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('vlan-hopping');
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await sim.getByRole('row', { name: /EVIL/ }).first().click();
  await expect(sim.getByText('802.1Q VLAN tag (inner)')).toBeVisible();
});

test('port security: shutdown err-disables the port', async ({ page }) => {
  await page.goto('/simulations/port-security');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['Puts the whole port into err-disabled state']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SW1' }).click();
  await expect(sim.getByText('err-disabled').first()).toBeVisible();
});

test('Switch Lab: putting PC-2 in another VLAN breaks the ping', async ({ page }) => {
  await page.goto('/sandbox');
  const sb = page.getByTestId('sandbox');
  await sb.locator('.react-flow__node').getByText('SW1', { exact: true }).click();
  await sb.getByLabel('Gi1/0/2 access VLAN').fill('20');
  await expect(sb.getByText('VLAN 20').first()).toBeVisible();
  await sb.getByRole('button', { name: 'Run' }).click();
  const sim = page.getByTestId('simulation');
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-1' }).click();
  await expect(sim.getByText(/Destination host unreachable|Request timed out/).first()).toBeVisible();
});
