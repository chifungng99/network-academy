import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.6: Module 09 — route selection, hop by hop, inter-VLAN routing, IPv6 static routes. */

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

/** For checkpoints that share options: answer them strictly in order. */
async function answerInOrder(sim: Locator, answers: string[]) {
  for (const a of answers) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    await expect(sim.getByText('Predict before you see')).toBeVisible();
    await sim.locator('[role="group"]').getByRole('button', { name: a, exact: true }).click();
    await expect(sim.getByText('Correct.')).toBeVisible();
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
  await sim.getByRole('button', { name: 'Go to end' }).click();
}

test('router decision: longest prefix, AD and default; show ip route', async ({ page }) => {
  await page.goto('/simulations/router-decision');
  const sim = page.getByTestId('simulation');
  await answerInOrder(sim, [
    'O 172.16.1.128/25 via R2',
    'S 172.16.1.0/24 via R3 — lower AD',
    'S* 0.0.0.0/0 via R2 (default)',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText('Gateway of last resort is 10.0.12.2 to network 0.0.0.0')).toBeVisible();
  await expect(sim.getByText('[110/2] via 10.0.12.2, Gi0/1')).toBeVisible();
});

test('hop by hop: MAC rewrite and TTL, then the IPv6 journey', async ({ page }) => {
  await page.goto('/simulations/multi-subnet-journey');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['MAC: R3’s Gi0/0 · IP: SRV1 (192.168.30.10)', '125']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByLabel('What if…').selectOption('ipv6');
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R2' }).click();
  await expect(sim.getByText('S 2001:db8:1::/64 [1/0] via fe80::1, Gi0/0')).toBeVisible();
});

test('inter-VLAN routing: predictions and a wrong-encapsulation fault', async ({ page }) => {
  await page.goto('/simulations/inter-vlan');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'Its default gateway, 192.168.10.1',
    'Gi0/0.20 — tagged VLAN 20, on the same physical port it arrived on',
    '127 — one router',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByLabel('What if…').selectOption('wrong-encap');
  await answerAll(sim, [
    'Its default gateway, 192.168.10.1',
    'Gi0/0.20 — tagged VLAN 20, on the same physical port it arrived on',
  ]);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Request timed out.')).toBeVisible();
});
