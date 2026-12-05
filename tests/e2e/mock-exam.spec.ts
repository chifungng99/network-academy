import { expect, test } from '@playwright/test';

/** Milestone 6.3: timed mock exams. */

test('a quick CCNA mock exam: answer, flag, move around, submit and review', async ({ page }) => {
  await page.goto('/practice');
  await page.getByRole('link', { name: /Cisco CCNA 200-301 v2\.0 Timed, weighted by domain/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /CCNA 200-301 v2\.0 mock exam/ })).toBeVisible();
  await page.getByRole('button', { name: 'Start the quick mock exam' }).click();

  await expect(page.getByText('Question 1 of 20')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveAccessibleName(/Time left: 2[34]:\d\d/);
  // No feedback while the exam runs.
  await page.getByRole('button', { name: 'Flag for review' }).click();
  await expect(page.getByRole('button', { name: 'Flagged for review' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Question 2 of 20')).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Questions' })
    .getByRole('button', { name: /^Question 1,.*flagged/ })
    .click();
  await expect(page.getByText('Question 1 of 20')).toBeVisible();

  await page.getByRole('button', { name: 'Submit exam' }).click();
  await expect(page.getByRole('alert')).toContainText('unanswered and will count as wrong');
  await page.getByRole('button', { name: 'Submit anyway' }).click();

  const result = page.getByRole('region', { name: 'Mock exam result' });
  await expect(result).toContainText(/\d+ of 20 correct/);
  await expect(page.getByRole('heading', { name: 'By domain' })).toBeVisible();
  await page.getByRole('button', { name: /Flagged \(1\)/ }).click();
  await expect(page.getByRole('link', { name: /Review the lesson:/ })).toHaveCount(1);

  await page.getByRole('button', { name: 'Take another mock exam' }).click();
  await expect(page.getByRole('heading', { name: 'Your mock exams' })).toBeVisible();
  await expect(page.getByText(/Quick, 20 questions/)).toBeVisible();
});

test('leaving mid-exam asks first', async ({ page }) => {
  await page.goto('/practice/mock/np009');
  await page.getByRole('button', { name: 'Start the quick mock exam' }).click();
  await expect(page.getByText('Question 1 of 20')).toBeVisible();
  const openMenu = page.getByRole('button', { name: 'Open menu' });
  /** On phones the sidebar is behind a menu button; open it unless it's already open. */
  const showNav = async () => {
    if ((await openMenu.isVisible()) && (await openMenu.getAttribute('aria-expanded')) !== 'true')
      await openMenu.click();
  };
  await showNav();
  await page.getByRole('link', { name: 'Glossary' }).first().click();
  const dialog = page.getByRole('alertdialog', { name: 'Leave the mock exam?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Stay in the exam' }).click();
  await expect(page.getByText('Question 1 of 20')).toBeVisible();
  await showNav();
  await page.getByRole('link', { name: 'Glossary' }).first().click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Leave without saving' }).click();
  await expect(page).toHaveURL(/\/glossary$/);
});

test('when time runs out the exam is submitted automatically', async ({ page }) => {
  await page.clock.install();
  await page.goto('/practice/mock/ccna2');
  await page.getByRole('button', { name: 'Start the quick mock exam' }).click();
  await expect(page.getByText('Question 1 of 20')).toBeVisible();
  await page.clock.fastForward('25:00');
  const result = page.getByRole('region', { name: 'Mock exam result' });
  await expect(result).toContainText('time ran out, so the exam was submitted automatically');
  await expect(result).toContainText('0 of 20 correct');
});
