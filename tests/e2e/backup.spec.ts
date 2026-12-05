import { expect, test } from '@playwright/test';

/** Milestone 7.1: keeping progress safe — the backup reminder and the Progress page. */

const progress = {
  state: {
    topics: {},
    checkpoints: {},
    assessments: {},
    labs: {},
    activeDays: ['2026-12-01', '2026-12-02', '2026-12-03'],
    cases: {},
    mocks: {},
  },
  version: 5,
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript((data) => {
    // Only on the first load, so reloads see what the app saved.
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('network-academy:progress', JSON.stringify(data));
      sessionStorage.setItem('seeded', '1');
    }
  }, progress);
});

test('with progress worth keeping and no export, the dashboard reminds; exporting clears it', async ({
  page,
}) => {
  await page.goto('/');
  const reminder = page.getByRole('region', { name: 'Back up your progress' });
  await expect(reminder).toContainText('you haven’t exported it yet');
  const download = page.waitForEvent('download');
  await reminder.getByRole('button', { name: 'Export progress' }).click();
  expect((await download).suggestedFilename()).toMatch(/^network-academy-progress-\d{4}-\d\d-\d\d\.json$/);
  await expect(reminder).toBeHidden();

  await page.goto('/progress');
  await expect(page.getByText(/^Last export: (?!never)/)).toBeVisible();
});

test('“Not now” hides the reminder, and it stays hidden after a reload', async ({ page }) => {
  await page.goto('/');
  const reminder = page.getByRole('region', { name: 'Back up your progress' });
  await reminder.getByRole('button', { name: 'Not now' }).click();
  await expect(reminder).toBeHidden();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await expect(reminder).toBeHidden();
});

test('the reminder links to the Backup section of the Progress page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'More about keeping it safe' }).click();
  await expect(page).toHaveURL(/\/progress#backup$/);
  await expect(page.getByText('Last export: never')).toBeInViewport();
});
