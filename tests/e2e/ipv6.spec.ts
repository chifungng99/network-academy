import { expect, test } from '@playwright/test';

/** Milestone 4.2: IPv6 — SLAAC & NDP simulation, address anatomy, compression drill. */

const ANSWERS = [
  'The unspecified address, ::',
  'PC-A builds it: the advertised /64 prefix plus its own interface ID',
  'To the solicited-node group ff02::1:ff00:20',
  'R1’s link-local address, fe80::1',
];

test('SLAAC & NDP: predictions, completion, and IPv6 device tables', async ({ page }) => {
  await page.goto('/simulations/slaac-ndp');
  const sim = page.getByTestId('simulation');
  for (let i = 0; i < 6; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) break;
    const group = sim.locator('[role="group"]');
    let clicked = false;
    for (const a of ANSWERS) {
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
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(
    sim.getByRole('row', { name: /Router Advertisement from 00:1e:7a:a1:00:00/ }).first(),
  ).toBeVisible();
  await expect(sim.getByRole('row', { name: /ARP/ })).toHaveCount(0);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('2001:db8:10:0:21a:a0ff:fe10:a/64')).toBeVisible();
  await expect(sim.getByText('::/0 via fe80::1', { exact: false })).toBeVisible();
  await expect(sim.getByText('Reply from 2001:db8:20::10: time<1ms').first()).toBeVisible();
});

test('rogue RA what-if sends the traffic to the attacker', async ({ page }) => {
  await page.goto('/simulations/slaac-ndp');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('rogue-ra');
  for (let i = 0; i < 4; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) break;
    for (const a of ANSWERS) {
      const b = sim.locator('[role="group"]').getByRole('button', { name: a, exact: true });
      if (await b.count()) {
        await b.click();
        break;
      }
    }
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Request timed out.')).toBeVisible();
  await expect(sim.getByText(/::\/0 via fe80::5eff:fe66:6666/)).toBeVisible();
});

test('address anatomy decodes EUI-64 and the drill grades answers', async ({ page }) => {
  await page.goto('/learn/06-ipv6/address-types');
  const ex = page.getByTestId('ipv6-anatomy');
  await expect(ex.getByText('Modified EUI-64 — from MAC 00:1a:a0:10:00:0a')).toBeVisible();
  await ex.getByLabel('IPv6 address').fill('FE80:0000:0000:0000:0000:0000:0000:0001');
  await expect(ex.getByText('Link-local (fe80::/10)')).toBeVisible();
  await expect(ex.getByText('fe80::1', { exact: true })).toBeVisible();

  await page.goto('/learn/06-ipv6/notation');
  const drill = page.getByTestId('ipv6-drill');
  const full = await drill.getByTestId('ipv6-drill-question').innerText();
  // Answer with the same address, uncompressed: valid but not the standard form.
  await drill.getByLabel('Your answer').fill(full);
  await drill.getByRole('button', { name: 'Check' }).click();
  await expect(drill.getByRole('status')).toContainText('Same address, but not the standard form');
  await drill.getByRole('button', { name: 'Next' }).click();
  await expect(drill.getByText('0/1 correct')).toBeVisible();
});
