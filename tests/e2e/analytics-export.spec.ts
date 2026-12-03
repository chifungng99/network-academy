import { expect, test } from '@playwright/test';

/** Milestone 5.4: weak-area analytics, and pcapng export from the packet list. */

const NOW = Date.now();
const result = (questionId: string, correct: boolean) => ({ questionId, correct, tags: ['subnetting'] });

/** One lesson answered badly (1 of 4 right), seeded in the app's own storage format. */
const seeded = {
  state: {
    topics: {
      '03-ipv4/subnetting': {
        openedAt: NOW - 60_000,
        simsCompleted: [],
        attempts: [
          {
            at: NOW - 30_000,
            score: 0.25,
            results: [result('x1', false), result('x2', false), result('x3', true), result('x4', false)],
            counted: false,
          },
        ],
        reviewStage: 0,
      },
    },
    checkpoints: {},
    assessments: {},
    labs: {},
    activeDays: [],
  },
  version: 3,
};

test('weak areas: a weak lesson and its exam objectives, with links to review', async ({ page }) => {
  await page.addInitScript((data) => {
    localStorage.setItem('network-academy:progress', JSON.stringify(data));
  }, seeded);

  await page.goto('/');
  await page.getByRole('link', { name: 'All weak areas, by lesson and exam objective' }).click();
  await expect(page).toHaveURL(/\/progress#weak-areas$/);

  const weak = page.getByRole('region', { name: 'Weak areas' });
  await expect(weak.getByText('Subnetting step by step', { exact: true }).first()).toBeVisible();
  await expect(weak.getByText('1/4 · 25%').first()).toBeVisible();
  await expect(weak.getByRole('link', { name: 'Review Subnetting step by step' })).toHaveAttribute(
    'href',
    '/learn/03-ipv4/subnetting',
  );

  // The questions aren't in the bank, so they count towards the lesson's objectives (CCNA 1.3, N+ 1.7).
  await expect(
    weak.getByText('Troubleshoot IPv4 address configuration, assignment, and subnetting'),
  ).toBeVisible();
  await weak.getByRole('tab', { name: 'Network+' }).click();
  await expect(weak.getByText('N+ 1.7')).toBeVisible();
});

test('weak areas: an empty state before any answers', async ({ page }) => {
  await page.goto('/progress');
  await expect(page.getByText('Nothing to analyse yet.')).toBeVisible();
});

test('the packet list saves a pcapng capture of the frames so far', async ({ page }) => {
  await page.goto('/simulations/arp-local');
  const sim = page.getByTestId('simulation');
  const save = sim.getByRole('button', { name: '.pcapng' });
  await expect(save).toBeDisabled();
  // Play to the first checkpoint (or the end): there are frames on the wire by then.
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await expect(save).toBeEnabled();
  const [download] = await Promise.all([page.waitForEvent('download'), save.click()]);
  expect(download.suggestedFilename()).toBe('arp-local.pcapng');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const bytes = Buffer.concat(chunks);
  expect(bytes.readUInt32LE(0)).toBe(0x0a0d0d0a); // Section Header Block
  expect(bytes.readUInt32LE(8)).toBe(0x1a2b3c4d); // byte-order magic
  expect(bytes.length).toBeGreaterThan(150); // more than the section header alone
});
