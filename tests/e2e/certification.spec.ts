import { expect, test } from '@playwright/test';

/** Milestone 6.2: the Certification page — objective trackers and pathways. */

const NOW = Date.now();
/** One practised lesson (simulation done, check passed): Interpreting the routing table. */
const seeded = {
  state: {
    topics: {
      '09-routing/routing-table': {
        openedAt: NOW - 120_000,
        simsCompleted: ['router-decision'],
        attempts: [{ at: NOW - 60_000, score: 1, results: [], counted: false }],
        reviewStage: 0,
        firstPassedAt: NOW - 60_000,
        nextReviewAt: NOW + 3 * 86_400_000,
      },
    },
    checkpoints: {},
    assessments: {},
    labs: {},
    activeDays: [],
    cases: {},
  },
  version: 4,
};

test('the CCNA tracker shows each domain and objective, with lessons and labs behind it', async ({
  page,
}) => {
  await page.goto('/certification');
  await expect(page.getByRole('heading', { level: 1, name: 'Certification' })).toBeVisible();
  const summary = page.getByRole('region', { name: 'Cisco CCNA 200-301 v2.0 summary' });
  await expect(summary.getByText('3 February 2027')).toBeVisible();
  await expect(summary.getByRole('img', { name: '0 of 29 objectives practised' })).toBeVisible();

  await expect(page.getByRole('heading', { name: /IP Routing/ })).toBeVisible();
  const row = page.locator('details').filter({ hasText: 'Troubleshoot IPv4 and IPv6 static routing' });
  await row.locator('summary').click();
  await expect(row.getByText('Lessons', { exact: true })).toBeVisible();
  await expect(
    row.getByRole('link', { name: /L07 · Static, default and floating static routes/ }),
  ).toBeVisible();
});

test('progress counts towards objectives, and the chosen exam drives the dashboard card', async ({
  page,
}) => {
  await page.addInitScript((data) => {
    localStorage.setItem('network-academy:progress', JSON.stringify(data));
  }, seeded);
  await page.goto('/certification');
  const ccna3 = page
    .locator('details')
    .filter({ hasText: 'Interpret a routing table to identify the next hop' });
  // One practised lesson out of the objective's many: progress shows, but it's still "learning".
  await expect(ccna3.locator('summary')).toContainText(/1 of \d+ lessons practised/);
  await expect(ccna3.locator('summary')).toContainText('Learning');

  await page.goto('/');
  await expect(
    page.getByRole('link', { name: /\d+\/29 Cisco CCNA 200-301 v2\.0 objectives practised/ }),
  ).toBeVisible();

  await page.goto('/certification');
  await page.getByRole('tab', { name: /Network\+ N10-009/ }).click();
  await page.getByLabel('This is the exam I’m preparing for').check();
  await page.goto('/');
  await expect(
    page.getByRole('link', { name: /\d+\/25 CompTIA Network\+ N10-009 objectives practised/ }),
  ).toBeVisible();
});

test('the security consultant pathway links the casebook and the lens index', async ({ page }) => {
  await page.goto('/certification');
  await page.getByRole('tab', { name: 'Security consultant' }).click();
  await expect(page.getByRole('link', { name: /Casebook 0 of 8 cases reviewed/ })).toBeVisible();
  await page.getByRole('link', { name: /Consultant lens index/ }).click();
  await expect(page).toHaveURL(/\/casebook#lens-index$/);
  await expect(page.getByRole('heading', { name: 'Consultant lens index' })).toBeInViewport();
});
