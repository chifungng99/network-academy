import { expect, test } from '@playwright/test';

/** Milestone 3.6: module assessments, labs, sandbox v1 and diagram zoom. */

test('a module assessment draws questions from every topic, grades by topic, and records the attempt', async ({
  page,
}) => {
  await page.goto('/learn/02-models');
  await page.getByRole('link', { name: /Module assessment/ }).click();
  await expect(page).toHaveURL(/\/practice\/assessment\/02-models$/);
  const a = page.getByTestId('assessment');
  await expect(a.getByText('a different set each time')).toBeVisible();
  await expect(a.getByText('Questions', { exact: true }).locator('..')).toContainText('24');
  await a.getByRole('button', { name: 'Start the assessment' }).click();
  const cards = a.locator('fieldset');
  await expect(cards).toHaveCount(24);
  // Answer everything with the first option / a wrong value: a fail, with a per-topic breakdown.
  for (const fs of await cards.all()) {
    const choice = fs.locator('input[type=radio], input[type=checkbox]').first();
    if (await choice.count()) await choice.check();
    const text = fs.locator('input[type=text]');
    if (await text.count()) await text.fill('0');
  }
  await a.getByRole('button', { name: 'Submit assessment' }).click();
  const result = a.getByRole('status', { name: 'Assessment result' });
  await expect(result).toContainText('not passed yet');
  await expect(result.getByRole('link')).toHaveCount(6 + 1); // six topics + "Back to the module"
  await result.getByRole('button', { name: 'Try a new set of questions' }).click();
  await expect(a.getByRole('button', { name: 'Submit assessment' })).toBeDisabled();

  await page.goto('/practice');
  await expect(page.getByRole('link', { name: /02\s*OSI & TCP\/IP models/ })).toBeVisible();
});

test('labs list, a lab page, and marking a lab done', async ({ page }) => {
  await page.goto('/labs');
  await expect(page.getByRole('heading', { name: 'Practical labs' })).toBeVisible();
  await page.getByRole('link', { name: /Two PCs on one subnet/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /L03 · Two PCs on one subnet/ })).toBeVisible();
  await page.getByText('Solutions and explanation').click();
  await expect(page.getByText(/192\.168\.10\.16\/28/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Mark lab as done' }).click();
  await expect(page.getByText('Marked as done')).toBeVisible();
  await page.goto('/labs');
  await expect(page.getByRole('link', { name: /Two PCs on one subnet/ })).toContainText('Done');
});

test('sandbox: the default network pings successfully on the engine', async ({ page }) => {
  await page.goto('/sandbox');
  const sb = page.getByTestId('sandbox');
  await expect(sb.locator('.react-flow__node').getByText('PC-1', { exact: true })).toBeVisible();
  await sb.getByRole('button', { name: 'Run' }).click();
  const sim = page.getByTestId('simulation');
  await expect(sim).toBeVisible();
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-1' }).click();
  await expect(sim.getByText(/Reply from 192\.168\.50\.12/).first()).toBeVisible();
});

test('sandbox: configuration problems block the run', async ({ page }) => {
  await page.goto('/sandbox');
  const sb = page.getByTestId('sandbox');
  await sb.getByRole('button', { name: 'Host' }).click();
  await expect(sb.getByText('PC-3 isn’t cabled to anything.')).toBeVisible();
  await expect(sb.getByRole('button', { name: 'Run' })).toBeDisabled();
  await sb.getByRole('button', { name: /Delete PC-3/ }).click();
  await expect(sb.getByRole('button', { name: 'Run' })).toBeEnabled();
});

test('diagram zoom', async ({ page }) => {
  await page.goto('/simulations/web-request-journey');
  const sim = page.getByTestId('simulation');
  const reset = sim.getByRole('button', { name: /reset zoom|zoom, reset/i });
  await reset.click(); // phones start zoomed in; begin from 1×
  await expect(sim.getByRole('region', { name: /zoomed/ })).toHaveCount(0);
  await sim.getByRole('button', { name: 'Zoom in' }).click();
  await expect(reset).toHaveText('1.5×');
  await expect(sim.getByRole('region', { name: /zoomed 1\.5×/ })).toBeVisible();
  await reset.click();
  await expect(sim.getByRole('region', { name: /zoomed/ })).toHaveCount(0);
});

test('on a phone-sized screen the diagram starts zoomed in', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/simulations/arp-local');
  const sim = page.getByTestId('simulation');
  await expect(sim.getByRole('region', { name: /zoomed 2×/ })).toBeVisible();
});
