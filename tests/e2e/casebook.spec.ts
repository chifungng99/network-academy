import { expect, test } from '@playwright/test';

/** Milestone 5.5: the consulting casebook. */

test('the casebook lists eight cases and the consultant lens index', async ({ page }) => {
  await page.goto('/casebook');
  await expect(page.getByRole('heading', { level: 1, name: 'Consulting casebook' })).toBeVisible();
  await expect(page.getByRole('img', { name: '0 of 8 cases reviewed' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Case 8: The weak-knowledge trap/ })).toBeVisible();
  const index = page.getByRole('region', { name: 'Consultant lens index' });
  // The exact list is checked by a unit test; here, that the index renders in full.
  expect(await index.getByRole('link').count()).toBeGreaterThan(80);
});

test('reviewing a case: flags are scored against the model findings, with decoys explained', async ({
  page,
}) => {
  await page.goto('/casebook/were-segmented');
  await expect(page.getByRole('heading', { level: 1, name: '“We’re segmented”' })).toBeVisible();

  // The any-any rule is the heart of the case; the guest ACL only looks alarming.
  await page
    .getByRole('button', { name: /^Flag line \d+: +permit ip any any$/ })
    .first()
    .click();
  await page
    .getByRole('button', { name: /^Flag line \d+: +deny ip any 10\.20\.0\.0 0\.0\.255\.255$/ })
    .click();
  await expect(page.getByText('2 flagged')).toBeVisible();
  await page.getByRole('button', { name: 'Submit my review' }).click();

  const results = page.getByRole('region', { name: 'Your review against the model findings' });
  await expect(
    results.getByText('You found 1 of 3 findings, with 1 flag that isn’t a finding'),
  ).toBeVisible();
  const found = results.getByRole('listitem').filter({ hasText: 'You found this' });
  await expect(found).toContainText('Inter-VLAN ACL permits all traffic');
  await expect(results.getByRole('listitem').filter({ hasText: 'You missed this' })).toHaveCount(2);
  await expect(results.getByText(/GUEST-IN is correct/)).toBeVisible();
  await expect(results.getByText(/VLANs separate broadcast domains/)).toBeVisible();

  await page.goto('/casebook');
  await expect(page.getByRole('img', { name: '1 of 8 cases reviewed' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Case 1: “We’re segmented”/ })).toContainText(
    'best: found 1 of 3',
  );
});

test('every case page opens, and an unknown case is not found', async ({ page }) => {
  for (const id of [
    'were-segmented',
    'firewall-review',
    'management-plane',
    'cloud-assessment',
    'remote-access',
    'wireless',
    'pci-segmentation',
    'weak-knowledge-trap',
  ]) {
    await page.goto(`/casebook/${id}`);
    await expect(page.getByRole('button', { name: 'Submit my review' })).toBeVisible();
  }
  await page.goto('/casebook/no-such-case');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('That page doesn’t exist');
});
