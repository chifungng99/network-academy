import { expect, test } from '@playwright/test';

/** Milestone 4.24: Module 21 — the VPC packet walk. */

test('VPC packet walk: a missing public default route kills the reply; the NACL ephemeral rule matters; private apps are unreachable', async ({
  page,
}) => {
  await page.goto('/learn/21-cloud/cloud-routing');
  const lab = page.getByTestId('vpc-walk');
  await expect(lab.getByRole('status')).toContainText('The connection works');
  await lab.getByLabel('Public route table: 0.0.0.0/0 → internet gateway').uncheck();
  await expect(lab.getByRole('status')).toContainText('the reply was dropped');

  await lab.getByRole('button', { name: 'Reset configuration' }).click();
  await lab
    .getByLabel(/^Connection/)
    .selectOption({ label: 'App server → update server on the internet (HTTPS)' });
  await expect(lab.getByText('Translates 10.0.2.20:49152 to 203.0.113.50:49152')).toBeVisible();
  await lab.getByLabel('Private subnet NACL: allow inbound TCP 1024–65535').uncheck();
  await expect(lab.getByRole('status')).toContainText('the reply was dropped');

  await lab.getByLabel(/^Connection/).selectOption({ label: 'Internet client → app server (TCP 8080)' });
  await expect(lab.getByRole('status')).toContainText('The request never arrives');
});
