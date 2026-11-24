import { expect, test } from '@playwright/test';

/** Milestone 3.2: Module 03 lessons and subnetting tools. */

test('Module 03 lists six published lessons', async ({ page }) => {
  await page.goto('/learn/03-ipv4');
  await expect(page.getByRole('heading', { level: 1, name: 'IPv4 addressing & subnetting' })).toBeVisible();
  for (const t of [
    'Binary for networking',
    'IPv4 addresses, subnet masks and CIDR',
    'Private, public and special addresses',
    'Subnetting step by step',
    'VLSM design',
    'Route summarisation',
  ]) {
    await expect(page.getByRole('link', { name: new RegExp(t) })).toBeVisible();
  }
  await expect(page.getByText('coming soon')).toHaveCount(0);
});

test('subnet explorer recalculates when the prefix changes', async ({ page }) => {
  await page.goto('/learn/03-ipv4/addresses-masks-cidr');
  const ex = page.getByTestId('subnet-explorer');
  await expect(ex.getByText('192.168.10.64/26', { exact: true })).toBeVisible();
  await ex.getByRole('button', { name: 'Longer prefix' }).click();
  await expect(ex.getByText('192.168.10.64/27', { exact: true })).toBeVisible();
  await expect(ex.getByText('192.168.10.95')).toBeVisible(); // broadcast of .64/27
  await ex.getByLabel('Subnet mask').fill('255.255.255.0');
  await expect(ex.getByText('192.168.10.0/24', { exact: true })).toBeVisible();
});

test('binary octet converts between bits and decimal', async ({ page }) => {
  await page.goto('/learn/03-ipv4/binary');
  const oct = page.getByTestId('octet-bits');
  await oct.getByLabel('Decimal').fill('224');
  await expect(oct.getByText('valid subnet-mask octet')).toBeVisible();
  await oct.getByRole('button', { name: /Place value 1:/ }).click();
  await expect(oct.getByText('could never appear in a subnet mask')).toBeVisible();
});

test('VLSM planner reports requirements that do not fit', async ({ page }) => {
  await page.goto('/learn/03-ipv4/vlsm');
  const v = page.getByTestId('vlsm-planner');
  await expect(v.getByText('192.168.1.0/25')).toBeVisible();
  await v.getByLabel('Address block to divide').fill('192.168.1.0/26');
  await expect(v.getByRole('alert')).toContainText('Does not fit');
});

test('subnetting drill gives a worked solution, and lesson links use the router', async ({ page }) => {
  await page.goto('/learn/03-ipv4/subnetting');
  await page.getByRole('link', { name: 'Subnetting drill', exact: true }).click();
  await expect(page).toHaveURL(/\/practice\/subnetting$/);
  const d = page.getByTestId('subnet-drill');
  await d.getByLabel('Your answer').fill('not-an-answer');
  await d.getByRole('button', { name: 'Check' }).click();
  await expect(d.getByText(/Not quite — the answer is/)).toBeVisible();
  await expect(d.locator('ol li').first()).toBeVisible();
  await d.getByRole('button', { name: 'Next question' }).click();
  await expect(d.getByLabel('Your answer')).toHaveValue('');
});

test('summary finder flags a non-exact summary', async ({ page }) => {
  await page.goto('/learn/03-ipv4/summarisation');
  const s = page.getByTestId('supernet-finder');
  await expect(s.getByText('172.16.4.0/22')).toBeVisible();
  await s.getByLabel('Networks to summarise').fill('192.168.1.0/24\n192.168.2.0/24');
  await expect(s.getByText('192.168.0.0/22')).toBeVisible();
  await expect(s.getByText(/Not exact/)).toBeVisible();
});

test('Module 03 lessons have no horizontal page scroll', async ({ page }) => {
  for (const topic of [
    'binary',
    'addresses-masks-cidr',
    'special-addresses',
    'subnetting',
    'vlsm',
    'summarisation',
  ]) {
    await page.goto(`/learn/03-ipv4/${topic}`);
    await expect(page.getByTestId('knowledge-check')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, topic).toBeLessThanOrEqual(0);
  }
});
