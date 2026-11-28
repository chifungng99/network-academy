import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.12: Module 13 — traceroute, syslog and SNMP traps. */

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

test('traceroute lists every hop, then shows a loop', async ({ page }) => {
  await page.goto('/simulations/traceroute');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['R2', '3']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText(/3 +<1 ms +10\.0\.23\.2/)).toBeVisible();
  await expect(sim.getByText(/Trace complete\./)).toBeVisible();
  await sim.getByLabel('What if…').selectOption('loop');
  await answerAll(sim, ['R2', 'A routing loop between R2 and R3']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText(/8 +<1 ms +10\.0\.12\.2/)).toBeVisible();
});

test('syslog and SNMP: only R2 reaches the management station', async ({ page }) => {
  await page.goto('/simulations/syslog-snmp');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['No — R1’s route to NMS1 went down with the link', 'UDP 162']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(sim.getByRole('row', { name: /SNMP/ }).first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'R1' }).click();
  await expect(sim.getByText(/%LINK-3-UPDOWN: Interface GigabitEthernet0\/1/)).toBeVisible();
  await sim.getByRole('tab', { name: 'NMS1' }).click();
  await expect(sim.getByText(/trap 10\.0\.23\.1/)).toBeVisible();
});
