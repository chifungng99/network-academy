import { expect, test } from '@playwright/test';

/** Milestone 3.5: the Layers view, the protocol stack elevator, and the Module 01 explainers. */

test('encapsulation lesson opens the elevator in the Layers view', async ({ page }) => {
  await page.goto('/learn/02-models/encapsulation');
  const sim = page.getByTestId('simulation');
  await expect(sim.getByRole('tab', { name: 'Layers' })).toHaveAttribute('aria-selected', 'true');
  await sim.focus();
  // Step 1: the browser's request — no frame yet.
  await page.keyboard.press('ArrowRight');
  await expect(sim.getByTestId('layers-view')).toHaveCount(0);
  await expect(sim.getByText(/isn’t handling a frame in this step/)).toBeVisible();
  // Answer the first checkpoint (outermost header) and land on PC-A's transmit.
  for (let i = 0; i < 8 && !(await sim.getByText('Predict before you see').isVisible()); i++)
    await page.keyboard.press('ArrowRight');
  await sim.getByRole('button', { name: 'The Ethernet header' }).click();
  await expect(sim.getByText('Correct.')).toBeVisible();
  await sim.getByRole('button', { name: 'Show me' }).click();
  const layers = sim.getByTestId('layers-view');
  await expect(layers).toBeVisible();
  await expect(layers.getByText('Encapsulating (going down)')).toBeVisible();
  await expect(layers.getByRole('list', { name: /protocol stack/ })).toContainText('Transport');
  await expect(layers.getByLabel('Headers')).toContainText('TCP');
});

test('a switch step in the Layers view stops at Layer 2', async ({ page }) => {
  await page.goto('/simulations/protocol-stack-elevator');
  const sim = page.getByTestId('simulation');
  await sim.getByRole('tab', { name: 'Layers' }).click();
  for (let i = 0; i < 6; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) break;
    const prompt = await sim.locator('[role="group"] h3').innerText();
    const answer = prompt.includes('outside')
      ? 'The Ethernet header'
      : prompt.includes('SW1')
        ? 'Layer 2 — it reads the destination MAC'
        : prompt.includes('R1')
          ? 'Layer 3'
          : 'Layer 7 — the web server reads the request';
    await sim.locator('[role="group"]').getByRole('button', { name: answer, exact: true }).click();
    await expect(sim.getByText('Correct.')).toBeVisible();
    await sim.getByRole('button', { name: 'Show me' }).click();
    if (prompt.includes('SW1')) {
      await expect(sim.getByTestId('layers-view').getByText('Up to forward, then down')).toBeVisible();
      await expect(
        sim.getByTestId('layers-view').getByText(/is a switch: it reads the Ethernet header/),
      ).toBeVisible();
    }
  }
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
});

test('cast-type explorer switches between delivery types', async ({ page }) => {
  await page.goto('/learn/01-fundamentals/cast-types');
  const ex = page.getByTestId('cast-type-explorer');
  await expect(ex.getByText('Unicast: one to one')).toBeVisible();
  await ex.getByRole('tab', { name: 'Broadcast' }).click();
  await expect(ex.getByText('ff:ff:ff:ff:ff:ff', { exact: false })).toBeVisible();
  await expect(ex.getByText(/Receivers:/)).toContainText('Router');
  await ex.getByRole('tab', { name: 'Anycast' }).click();
  await expect(ex.getByText('Anycast: one to the nearest of many')).toBeVisible();
});

test('packet vs circuit race finishes and names a winner', async ({ page }) => {
  await page.goto('/learn/01-fundamentals/switching-methods');
  const ex = page.getByTestId('packet-vs-circuit');
  await ex.getByRole('button', { name: 'Race', exact: true }).click();
  await expect(ex.getByText(/^done in/).first()).toBeVisible({ timeout: 8000 });
  await expect(ex.getByText('Packet switching', { exact: true }).last()).toBeVisible();
});

test('bandwidth explainer shows the window limit without window scaling', async ({ page }) => {
  await page.goto('/learn/01-fundamentals/performance');
  const ex = page.getByTestId('bandwidth-pipe');
  // Range inputs can't be filled; move the RTT slider to its maximum (300 ms) from the keyboard.
  await ex.getByLabel(/Latency/).focus();
  await page.keyboard.press('End');
  await ex.getByLabel('Download').selectOption({ index: 2 });
  await ex.getByRole('checkbox').uncheck();
  await expect(ex.getByText('TCP window ÷ RTT')).toBeVisible();
  await ex.getByRole('checkbox').check();
  await expect(ex.getByText('Link bandwidth')).toBeVisible();
});

test('Module 01 and 02 lessons render without horizontal scroll', async ({ page }) => {
  for (const path of ['/learn/01-fundamentals/performance', '/learn/02-models/osi']) {
    await page.goto(path);
    await expect(page.getByTestId('knowledge-check')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});
