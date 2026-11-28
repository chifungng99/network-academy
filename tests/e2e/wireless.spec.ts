import { expect, test } from '@playwright/test';

/** Milestone 4.22: Module 18 — the channel planner and the WPA handshake explainers. */

test('channel planner: everything on channel 6 contends; 1/6/11 is clean; 80 MHz brings conflicts back', async ({
  page,
}) => {
  await page.goto('/learn/18-wireless/bands-channels');
  const lab = page.getByTestId('channel-planner');
  await expect(lab.getByRole('status')).toContainText('take turns');
  await lab.getByRole('button', { name: 'The 1 / 6 / 11 pattern' }).click();
  await expect(lab.getByRole('status')).toContainText('No neighbour shares or overlaps a channel');
  await lab.getByLabel('AP2 channel').selectOption('3');
  await expect(lab.getByRole('status')).toContainText('Overlapping channels are the worst case');
  await lab.getByRole('button', { name: 'The same plan at 80 MHz' }).click();
  await expect(lab.getByRole('status')).toContainText('only two blocks');
});

test('WPA handshake: WPA2 wrong passphrase fails at message 2; WPA3 stops the offline attack', async ({
  page,
}) => {
  await page.goto('/learn/18-wireless/wpa');
  const lab = page.getByTestId('wpa-handshake');
  await lab.getByRole('button', { name: 'Show all' }).click();
  await expect(lab.getByRole('status')).toContainText('keys derived without the passphrase');
  await lab.getByLabel('Client types the wrong passphrase').check();
  await lab.getByRole('button', { name: 'Show all' }).click();
  await expect(lab.getByRole('status')).toContainText('fails at message 2');
  await lab.getByLabel('Security').selectOption('wpa3');
  await lab.getByLabel('An attacker is listening nearby').check();
  await lab.getByRole('button', { name: 'Show all' }).click();
  await expect(lab.getByText('Captured exchange — nothing to crack')).toBeVisible();
  await expect(lab.getByRole('status')).toContainText('fails at SAE Confirm');
});
