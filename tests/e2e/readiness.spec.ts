import { expect, test } from '@playwright/test';

/** Milestone 6.4: readiness scoring on the Certification page. */

const NOW = Date.now();
const base = {
  topics: {},
  checkpoints: {},
  assessments: {},
  labs: {},
  activeDays: [],
  cases: {},
};

/** One full-length CCNA mock at 74%, weakest in Switching and Network Access. */
const fullMock = {
  at: NOW - 3_600_000,
  length: 'full',
  questions: 100,
  allowed: 7200,
  used: 6500,
  timedOut: false,
  score: 0.74,
  domainScores: {
    '1': { correct: 19, total: 25 },
    '2': { correct: 16, total: 25 },
    '3': { correct: 17, total: 20 },
    '4': { correct: 15, total: 20 },
    '5': { correct: 7, total: 10 },
  },
  objectiveScores: {},
};

const seed = (data: object) => {
  localStorage.setItem('network-academy:progress', JSON.stringify(data));
};

test('without a mock exam, readiness is capped and points to one', async ({ page }) => {
  await page.addInitScript(seed, { state: { ...base, mocks: {} }, version: 5 });
  await page.goto('/certification');
  const panel = page.getByRole('region', { name: 'Readiness' });
  await expect(panel).toContainText('Not yet');
  await expect(panel).toContainText('No mock exam yet, so every domain is capped at 70');
  await panel.getByRole('link', { name: 'Take a mock exam' }).click();
  await expect(page).toHaveURL(/\/practice\/mock\/ccna2$/);
});

test('a mock exam moves readiness and names what to work on first', async ({ page }) => {
  await page.addInitScript(seed, { state: { ...base, mocks: { ccna2: [fullMock] } }, version: 5 });
  await page.goto('/certification');
  const panel = page.getByRole('region', { name: 'Readiness' });
  await expect(panel).toContainText('Getting there');
  await expect(panel).not.toContainText('No mock exam yet');
  await expect(panel).toContainText('mocks 16/25');
  await expect(panel).toContainText(/Work on first:\s*Switching and Network Access/);
  await panel.getByText('How this is worked out').click();
  await expect(panel).toContainText('last 3 mock exams (60%)');

  // Network+ has no mock yet, so its panel is capped.
  await page.getByRole('tab', { name: /Network\+ N10-009/ }).click();
  await expect(page.getByRole('region', { name: 'Readiness' })).toContainText('No mock exam yet');
});
