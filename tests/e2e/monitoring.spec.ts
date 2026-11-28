import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.19: Module 17 — a port scan and ARP spoofing, detected by SPAN + IDS, NetFlow and a SIEM. */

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

test('attack and detect: the IDS alerts reach the SIEM; without SPAN the scan is missed', async ({
  page,
}) => {
  await page.goto('/simulations/attack-and-defend');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, [
    'closed — SRV1 answers RST',
    'Many one-packet flows from one source to different ports',
  ]);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(sim.getByRole('row', { name: /CFLOW/ }).first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SIEM1' }).click();
  await expect(sim.getByText(/TCP port scan: 192\.168\.10\.66/).first()).toBeVisible();
  await sim.getByLabel('What if…').selectOption('no-span');
  await answerAll(sim, [
    'closed — SRV1 answers RST',
    'No — they’re unicast to R1’s MAC, so SW1 sends them only to R1’s port',
  ]);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'IDS1' }).click();
  await expect(sim.getByText(/ARP spoofing: 192\.168\.10\.1 claimed/).first()).toBeVisible();
  await expect(sim.getByText(/TCP port scan/)).toHaveCount(0);
});
