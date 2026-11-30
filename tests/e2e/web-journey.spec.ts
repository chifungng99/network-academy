import { expect, test, type Locator } from '@playwright/test';

/** Milestone 3.4: the web request journey (Module 00), TLS, QUIC and key-moments playback. */

const ANSWERS = [
  'Look up its IP address with DNS',
  'The home router’s (192.168.1.1)',
  'A .com TLD server',
  'A root server',
  '203.0.113.2 — the home router’s public address',
  'The site name (SNI), but not the page or the request',
  'UDP, port 443',
];

async function answerAll(sim: Locator) {
  for (let i = 0; i < 10; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) return;
    const group = sim.locator('[role="group"]');
    let clicked = false;
    for (const a of ANSWERS) {
      const b = group.getByRole('button', { name: a, exact: true });
      if (await b.count()) {
        await b.click();
        await expect(sim.getByText('Correct.')).toBeVisible();
        clicked = true;
        break;
      }
    }
    expect(clicked, await group.locator('h3').innerText()).toBe(true);
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
}

test('Module 00 lesson: key moments mode plays only narrated steps', async ({ page }) => {
  await page.goto('/learn/00-orientation/web-request-journey');
  const sim = page.getByTestId('simulation');
  const toggle = sim.getByLabel('Key moments only');
  await expect(toggle).toBeChecked();
  await sim.focus();
  await page.keyboard.press('ArrowRight');
  await expect(sim.getByRole('heading', { name: 'You press Enter' })).toBeVisible();
  // The next key moment is the DNS cache miss (step 2), guarded by a prediction.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(sim.getByText('Predict before you see')).toBeVisible();
  await sim.getByRole('button', { name: ANSWERS[0], exact: true }).click();
  await sim.getByRole('button', { name: 'Show me' }).click();
  await expect(sim.getByRole('heading', { name: '1. A name needs an address' })).toBeVisible();

  // Turning it off walks every step.
  await toggle.uncheck();
  await sim.focus(); // keys typed into the checkbox are ignored by the simulation
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  // From step 2: one press may first finish the current animation, so we land on step 3 or 4 —
  // never on a later key moment (the next narrated step is far beyond).
  await expect(sim.getByText(/^Step [34] of \d+$/)).toBeVisible();
});

test('HTTPS journey: completes, and the TLS records are inspectable', async ({ page }) => {
  await page.goto('/simulations/web-request-journey');
  const sim = page.getByTestId('simulation');
  await answerAll(sim);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await sim
    .getByRole('row', { name: /Client Hello \(SNI=www\.example\.com\)/ })
    .first()
    .click();
  await expect(sim.getByText('Transport Layer Security')).toBeVisible();
  await sim
    .getByRole('row', { name: /Server Hello, Change Cipher Spec, Application Data/ })
    .first()
    .click();
  await expect(sim.getByText('Encrypted payload').first()).toBeVisible();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'Laptop' }).click();
  await expect(sim.getByText(/HTTP\/2 200 OK — 119 bytes/)).toBeVisible();
});

test('HTTP/3 what-if runs over QUIC', async ({ page }) => {
  await page.goto('/simulations/web-request-journey');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('http3');
  await answerAll(sim);
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
  await expect(sim.getByRole('row', { name: /QUIC/ }).first()).toBeVisible();
  await expect(sim.getByRole('row', { name: /TLSv1\.3/ })).toHaveCount(0);
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'Laptop' }).click();
  await expect(sim.getByText(/HTTP\/3 200 — 119 bytes/)).toBeVisible();
});

test('the how-to-use lesson renders with its simulation and check', async ({ page }) => {
  await page.goto('/learn/00-orientation/how-to-use');
  await expect(page.getByRole('heading', { level: 1, name: 'How to use Network Academy' })).toBeVisible();
  await expect(page.getByTestId('simulation')).toBeVisible();
  await expect(page.getByTestId('knowledge-check')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
