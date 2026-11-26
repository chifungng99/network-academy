import { expect, test, type Locator } from '@playwright/test';

/** Milestone 4.10: Module 11 — TCP windows, slow start, loss recovery, flow control. */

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

test('TCP window: slow start and the TCP transfer table', async ({ page }) => {
  await page.goto('/simulations/tcp-window');
  const sim = page.getByTestId('simulation');
  await answerAll(sim, ['2 segments — one more per ACK']);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(sim.getByRole('row', { name: /Len=1460/ }).first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'SRV1' }).click();
  await expect(sim.getByText('23,360 bytes', { exact: true })).toBeVisible();
});

test('TCP window: fast retransmit after a lost segment', async ({ page }) => {
  await page.goto('/simulations/tcp-window');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('loss-fast');
  await answerAll(sim, ['2 segments — one more per ACK', 'Resends that segment immediately and halves cwnd']);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Retransmissions')).toBeVisible();
});

test('the ports and sockets lesson renders its port table', async ({ page }) => {
  await page.goto('/learn/11-transport/ports-sockets');
  await expect(page.getByRole('heading', { name: 'Ports and sockets', level: 1 })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'RDP', exact: true })).toBeVisible();
});
