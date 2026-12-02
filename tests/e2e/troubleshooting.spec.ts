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

/** Milestone 5.2: tickets 7–10 and the Terminal view of the device tables. */
test('tickets 7–10: a native VLAN mismatch read from show interfaces trunk', async ({ page }) => {
  await page.goto('/simulations/troubleshooting-tickets-2');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['Sends it to 10.0.50.10 as a unicast, adding its own address as giaddr']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();

  await sim.getByLabel('What if…').selectOption('ticket-7');
  await answerAll(sim, ['Native VLAN mismatch on the trunk between SW1 and SW2']);
  await expect(sim.getByText('Cause: native VLAN mismatch on the trunk').first()).toBeVisible();

  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SW1' }).click();
  await sim.getByRole('button', { name: 'Terminal', exact: true }).click();
  await sim.getByRole('button', { name: 'show interfaces trunk', exact: true }).click();
  const out = sim.getByLabel('Output of show interfaces trunk');
  await expect(out).toContainText('SW1# show interfaces trunk');
  await expect(out).toContainText(/trunking\s+10/);
  await sim.getByRole('tab', { name: 'SW2' }).click();
  await sim.getByRole('button', { name: 'show interfaces trunk', exact: true }).click();
  await expect(sim.getByLabel('Output of show interfaces trunk')).toContainText(/trunking\s+99/);
});

test('ticket 10: duplex mismatch shows as retransmissions and error counters', async ({ page }) => {
  await page.goto('/simulations/troubleshooting-tickets-2');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('ticket-10');
  await answerAll(sim, ['Duplex mismatch between PC-A and its switch port']);
  await expect(sim.getByText('Cause: duplex mismatch').first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SW1' }).click();
  await sim.getByRole('button', { name: 'Tables', exact: true }).click();
  await expect(sim.getByText('Interface errors')).toBeVisible();
  await expect(sim.getByText('a-half')).toBeVisible();
});
