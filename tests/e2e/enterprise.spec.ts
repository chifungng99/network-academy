import { expect, test } from '@playwright/test';

/** Milestone 4.23: Module 19 — the spine-leaf explorer and the QoS lab. */

test('spine-leaf: 3:1 by default; losing a spine costs capacity, not connectivity', async ({ page }) => {
  await page.goto('/learn/19-enterprise/spine-leaf');
  const lab = page.getByTestId('spine-leaf');
  await expect(lab.getByRole('status')).toContainText('A typical data-centre design');
  await expect(lab.getByText('3:1')).toBeVisible();
  await lab.getByLabel('Failed spines').selectOption('1');
  await expect(lab.getByText('4:1')).toBeVisible();
  await expect(lab.getByRole('status')).toContainText('loses 25% of its capacity, not its connectivity');
  await lab.getByLabel('Leaf-to-spine links').selectOption('400'); // 1,600 Gb/s up
  await lab.getByLabel('Failed spines').selectOption('0');
  await expect(lab.getByRole('status')).toContainText('Non-blocking');
});

test('QoS lab: FIFO lets the backup hurt voice; LLQ protects it; too many calls hit the policer', async ({
  page,
}) => {
  await page.goto('/learn/19-enterprise/qos');
  const lab = page.getByTestId('qos-lab');
  await expect(lab.getByRole('status')).toContainText('FIFO treats every packet alike');
  await lab.getByLabel('Queuing').selectOption('llq');
  await expect(lab.getByRole('status')).toContainText('Voice goes first');
  await lab.getByRole('button', { name: 'Too many calls on a busy link' }).click();
  await expect(lab.getByRole('status')).toContainText('call admission control');
  await lab.getByRole('button', { name: 'A normal hour' }).click();
  await expect(lab.getByRole('status')).toContainText('No congestion');
});
