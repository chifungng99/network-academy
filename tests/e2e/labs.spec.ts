import { expect, test } from '@playwright/test';

/** Milestone 5.1: labs L04–L09, the labs list, and lessons linking to their labs. */

test('the labs list groups all eighteen labs by level and tracks progress', async ({ page }) => {
  await page.goto('/labs');
  await expect(page.getByRole('heading', { level: 1, name: 'Practical labs' })).toBeVisible();
  await expect(page.getByRole('img', { name: '0 of 18 labs done' })).toBeVisible();
  const intermediate = page.getByRole('region', { name: 'Intermediate' });
  for (const title of [
    /VLANs and trunks across two switches/,
    /Inter-VLAN routing/,
    /Static, default and floating static routes/,
    /Single-area OSPF/,
    /TCP handshake, teardown and a TLS 1\.3 handshake/,
  ])
    await expect(intermediate.getByRole('link', { name: title })).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Beginner' }).getByRole('link', { name: /Switch MAC learning/ }),
  ).toBeVisible();
  const advanced = page.getByRole('region', { name: 'Advanced' });
  for (const title of [
    /Linux firewall segmentation/,
    /Layer 2 security/,
    /Build a segmented enterprise network to a brief/,
    /Break\/fix: five faulty networks/,
    /Hybrid cloud: a VPC/,
    /Automation: Ansible/,
  ])
    await expect(advanced.getByRole('link', { name: title })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start with L00' })).toBeVisible();
});

test('the cloud lab needs no account: it embeds the VPC packet walk', async ({ page }) => {
  await page.goto('/labs/L16-cloud-vpc');
  await expect(page.getByRole('heading', { level: 1, name: /L16 · Hybrid cloud/ })).toBeVisible();
  await expect(page.getByText('No cloud account needed')).toBeVisible();
  const walk = page.getByTestId('vpc-walk');
  await expect(walk.getByRole('status')).toContainText('The connection works');
});

test('a new lab renders with its objectives, solutions and neighbours', async ({ page }) => {
  await page.goto('/labs/L05-vlans-trunks');
  await expect(
    page.getByRole('heading', { level: 1, name: /L05 · VLANs and trunks across two switches/ }),
  ).toBeVisible();
  await expect(page.getByText('CCNA 2.1', { exact: true })).toBeVisible();
  await page.getByText('Solutions and explanation').click();
  await expect(page.getByText(/advertises each port's native VLAN/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Inter-VLAN routing.*→/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /← Switch MAC learning/ })).toBeVisible();
});

test('a lesson links to the lab that practises it, and shows when it is done', async ({ page }) => {
  await page.goto('/labs/L04-mac-learning');
  await page.getByRole('button', { name: 'Mark lab as done' }).click();
  await expect(page.getByText('Marked as done')).toBeVisible();

  await page.goto('/learn/07-switching/mac-table');
  const labs = page.getByRole('region', { name: 'Practise it in a lab' }).filter({ visible: true });
  const link = labs.getByRole('link', { name: /Switch MAC learning/ });
  await expect(link).toBeVisible();
  await expect(link.getByLabel('Done')).toBeVisible();
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: /L04 · Switch MAC learning/ })).toBeVisible();

  await page.goto('/labs');
  await expect(page.getByRole('img', { name: '1 of 18 labs done' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Switch MAC learning/ })).toContainText('Done');
});
