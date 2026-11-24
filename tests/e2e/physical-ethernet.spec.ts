import { expect, test } from '@playwright/test';

/** Milestone 4.1: Module 04 explainers and the completed Module 05. */

test('duplex mismatch: forced full vs auto shows the classic counters', async ({ page }) => {
  await page.goto('/learn/04-physical/speed-duplex');
  const ex = page.getByTestId('duplex-mismatch');
  await expect(ex.getByRole('status')).toContainText('DUPLEX MISMATCH');
  await ex.getByRole('button', { name: /Send 2,000 slots/ }).click();
  await expect(ex.getByText('show interfaces Gi1/0/5 (switch)')).toBeVisible();
  // Fix it: both on auto.
  await ex.getByLabel('Switch port (SW1 Gi1/0/5)').selectOption('auto');
  await expect(ex.getByRole('status')).toContainText('1000 Mb/s full');
  await expect(ex.getByRole('status')).not.toContainText('MISMATCH');
});

test('cable picker narrows options by distance and environment', async ({ page }) => {
  await page.goto('/learn/04-physical/fibre');
  const ex = page.getByTestId('cable-picker');
  await expect(ex.getByRole('cell', { name: '10GBASE-T' }).first()).toBeVisible(); // 80 m at 10 Gb/s: Cat6a qualifies
  await ex.getByLabel(/Between buildings/).check();
  await expect(ex.getByRole('cell', { name: '10GBASE-T' })).toHaveCount(0);
  await expect(ex.getByRole('cell', { name: '10GBASE-SR' })).toBeVisible();
});

test('interface counter reader grades a diagnosis', async ({ page }) => {
  await page.goto('/learn/04-physical/interface-errors');
  const ex = page.getByTestId('counter-reader');
  await ex.getByRole('tab', { name: 'Case E' }).click();
  await ex.getByRole('button', { name: /MTU mismatch/ }).click();
  await expect(ex.getByRole('status')).toContainText('Correct.');
  await expect(ex.getByText('1/6 diagnosed correctly')).toBeVisible();
});

test('Modules 04 and 05 are fully published and offer assessments', async ({ page }) => {
  for (const id of ['04-physical', '05-ethernet-arp']) {
    await page.goto(`/learn/${id}`);
    await expect(page.getByText('coming soon')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Module assessment/ })).toBeVisible();
  }
});
