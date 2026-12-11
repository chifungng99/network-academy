import { expect, test } from '@playwright/test';

/** Learner feedback, round 2: a steady page while frames arrive, glossary terms that return you to
 * your place, and room to read with the menu and module guide tucked away. */

test('new frames in the packet list never move the page', async ({ page }) => {
  await page.goto('/learn/00-orientation/how-to-use');
  const sim = page.getByTestId('simulation');
  const next = sim.getByRole('button', { name: 'Next step' });
  const list = sim.getByLabel('Packet list (scrollable)');
  // Put the top of the packet list near the bottom of the window, so new rows arrive out of sight:
  // the case where the page used to jump down to show them.
  await list.evaluate((el) =>
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight + 60),
  );
  // Turn off scroll anchoring, so panels opening and closing above don't change scrollY: then only
  // code that scrolls the page can, which is what this test is about.
  await page.addStyleTag({ content: 'html, body { overflow-anchor: none; }' });
  const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
  let y = await scrollY();
  for (let i = 0; i < 16; i++) {
    const checkpoint = sim.getByRole('group').filter({ hasText: 'Predict before you see' });
    if (await checkpoint.isVisible()) {
      // Any answer will do. Answering moves focus to the feedback, which may scroll (the test answers
      // off screen; a learner answers what they're looking at), so measure again afterwards.
      await checkpoint
        .getByRole('button')
        .first()
        .evaluate((b: HTMLElement) => b.click());
      await sim.getByRole('button', { name: 'Show me' }).evaluate((b: HTMLElement) => b.click());
      y = await scrollY();
    }
    // Click in script: Playwright's own click scrolls the button into view first.
    if (await next.isEnabled()) await next.evaluate((b: HTMLElement) => b.click());
    await page.waitForTimeout(60);
    expect(await scrollY()).toBe(y);
  }
  await expect(list.locator('tbody tr')).not.toHaveCount(1);
});

test('a glossary term shows its definition on hover, and Back returns to the same spot', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Hover is a pointer interaction; touch is covered below.');
  await page.goto('/learn/00-orientation/how-to-use');
  const term = page.getByRole('link', { name: 'ARP', exact: true }).first();
  await term.scrollIntoViewIfNeeded();
  await term.hover();
  await expect(page.getByRole('tooltip').filter({ hasText: 'Address Resolution Protocol' })).toBeVisible();
  await expect(page.getByText('Click for the full glossary entry').first()).toBeVisible();

  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(200);
  await term.click();
  await expect(page).toHaveURL(/\/glossary#arp$/);
  // A "See also" jump inside the glossary doesn't get in the way of Back.
  await page.locator('#term-arp').getByRole('link', { name: 'MAC address', exact: true }).click();
  await expect(page).toHaveURL(/\/glossary#mac-address$/);
  await page.getByRole('button', { name: 'Back to How to use Network Academy' }).click();
  await expect(page).toHaveURL(/\/learn\/00-orientation\/how-to-use$/);
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(Math.round(y));
});

test('on a touch screen the first tap shows the definition, the second opens the glossary', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Touch only.');
  await page.goto('/learn/00-orientation/how-to-use');
  const term = page.getByRole('link', { name: 'ARP', exact: true }).first();
  await term.scrollIntoViewIfNeeded();
  await term.tap();
  await expect(page.getByText('Tap again for the full glossary entry')).toBeVisible();
  await expect(page).toHaveURL(/how-to-use$/);
  await term.tap();
  await expect(page).toHaveURL(/\/glossary#arp$/);
  await expect(page.getByRole('button', { name: /^Back to / })).toBeVisible();
});

test('the menu and the module guide can be hidden and brought back, and stay as left', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'Phones already show the menu on demand.');
  await page.goto('/learn/00-orientation/how-to-use');
  const menu = page.getByRole('complementary', { name: 'Main navigation' });
  await expect(menu).toBeVisible();
  await page.getByRole('button', { name: 'Hide menu' }).click();
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Hide guide' }).click();
  await expect(page.getByText('On this page')).toBeHidden();

  await page.reload();
  await expect(menu).toBeHidden();
  await page.getByRole('button', { name: 'Show menu' }).click();
  await expect(menu).toBeVisible();
  await page.getByRole('button', { name: 'Show module guide' }).click();
  await expect(page.getByText('On this page')).toBeVisible();
});
