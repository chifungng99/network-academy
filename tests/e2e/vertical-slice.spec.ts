import { expect, test, type Page } from '@playwright/test';

/**
 * The Phase 2 vertical slice: dashboard → ARP lesson → simulation with prediction checkpoints →
 * knowledge check → progress reflected on the dashboard.
 */

const CORRECT: Record<string, string> = {
  // checkpoint id → option label
  'sw1-broadcast': 'Sends it out of every other port in the VLAN',
  'pc-c-reaction': 'Discards it: the target IP isn’t its own',
  'sw1-reply-port': 'Gi1/0/1 only',
  'pc-b-needs-arp': 'No — it already learned PC-A’s MAC',
};

async function completeSimulation(page: Page) {
  const sim = page.getByTestId('simulation');
  for (let i = 0; i < Object.keys(CORRECT).length; i++) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    await expect(sim.getByText('Predict before you see')).toBeVisible();
    const prompt = await sim.locator('[role="group"] h3').innerText();
    const id = prompt.includes('What does SW1 do')
      ? 'sw1-broadcast'
      : prompt.includes('PC-C receives')
        ? 'pc-c-reaction'
        : prompt.includes('Which port(s)')
          ? 'sw1-reply-port'
          : 'pc-b-needs-arp';
    await sim.getByRole('button', { name: CORRECT[id] }).click();
    await expect(sim.getByText('Correct.')).toBeVisible();
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
  await sim.getByRole('button', { name: 'Go to end' }).click();
  await expect(sim.getByText('Simulation complete.')).toBeVisible();
}

async function answerKnowledgeCheck(page: Page) {
  const check = page.getByTestId('knowledge-check');
  const pick = (label: string) => check.getByText(label, { exact: false }).first().click();
  await pick('The frame needs PC-B’s MAC address as its destination');
  await pick('ff:ff:ff:ff:ff:ff');
  await pick('Unicast, directly to the MAC address of the device that asked');
  await check.locator('fieldset').nth(3).getByText('10.1.1.1', { exact: true }).click();
  await pick('ARP messages are carried directly inside Ethernet frames');
  await pick('The target of an ARP request normally caches');
  await pick('ARP replies are not authenticated');
  await check.getByLabel('Answer to question 6').fill('0x0806');

  // Ordering question: move items until they are in the right order.
  const target = [
    'checks its ARP cache',
    'sends an ARP request',
    'learns PC-A’s MAC and floods',
    'sends a unicast ARP reply',
    'sends the ICMP Echo Request',
  ];
  const order = check.locator('fieldset').nth(6).locator('ol > li');
  for (let pos = 0; pos < target.length; pos++) {
    let idx = -1;
    const texts = await order.allInnerTexts();
    idx = texts.findIndex((t) => t.includes(target[pos]!));
    while (idx > pos) {
      await order
        .nth(idx)
        .getByRole('button', { name: /Move .* up/ })
        .click();
      idx--;
    }
  }

  await pick('PC-C — it received the ARP request');
  await pick('The PC sent ARP requests for 192.168.10.50 and nothing answered');
  await pick('PC-A treats PC-B as remote and ARPs for its default gateway instead');
  await pick('Dynamic ARP Inspection, backed by DHCP snooping');
  await check.getByRole('button', { name: 'Submit answers' }).click();
}

test('dashboard recommends the earliest published lesson', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('topics mastered')).toBeVisible();
  await page.getByRole('link', { name: /Start lesson/ }).click();
  await expect(page).toHaveURL(/\/learn\/00-orientation\/how-to-use$/);
  await expect(page.getByRole('heading', { level: 1, name: 'How to use Network Academy' })).toBeVisible();
});

test('full vertical slice: simulation + knowledge check → practised', async ({ page }) => {
  await page.goto('/learn/05-ethernet-arp/arp');
  await completeSimulation(page);
  await answerKnowledgeCheck(page);
  const check = page.getByTestId('knowledge-check');
  await expect(check.getByText('100% — 11 of 11 correct')).toBeVisible();
  await expect(check.getByText('Practised', { exact: true })).toBeVisible();
  await expect(page.getByTestId('toasts').getByText('Lesson practised')).toBeVisible();

  await page.goto('/');
  await expect(page.getByText('0 practised', { exact: false })).toHaveCount(0);
  await expect(page.getByText('1 practised', { exact: false })).toBeVisible();
});

test('a failed knowledge check shows explanations and does not count', async ({ page }) => {
  await page.goto('/learn/05-ethernet-arp/arp');
  const check = page.getByTestId('knowledge-check');
  await expect(check.locator('fieldset').first()).toBeVisible();
  // Answer everything with the first option / a wrong value.
  for (const fs of await check.locator('fieldset').all()) {
    const radio = fs.locator('input[type=radio], input[type=checkbox]').first();
    if (await radio.count()) await radio.check();
    const text = fs.locator('input[type=text]');
    if (await text.count()) await text.fill('0x0800');
  }
  await check.getByRole('button', { name: 'Submit answers' }).click();
  await expect(check.getByText(/You need 80% to pass/)).toBeVisible();
  await expect(check.getByText('In progress', { exact: true })).toBeVisible();
});

test('keyboard controls drive the simulation', async ({ page }) => {
  await page.goto('/simulations/arp-local');
  const sim = page.getByTestId('simulation');
  await sim.focus();
  await page.keyboard.press('ArrowRight');
  await expect(sim.getByText(/^Step 1 of \d+$/)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(sim.getByText(/^Step [23] of \d+$/)).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('r');
  await expect(sim.getByText(/^\d+ steps\.$/)).toBeVisible();
});

test('what-if variant: PC-B switched off ends in "Destination host unreachable"', async ({ page }) => {
  await page.goto('/simulations/arp-local');
  const sim = page.getByTestId('simulation');
  await sim.getByLabel('What if…').selectOption('pc-b-off');
  // This variant's trace still contains two checkpointed moments (the flood, and PC-C's reaction).
  for (;;) {
    await sim.getByRole('button', { name: 'Go to end' }).click();
    if (!(await sim.getByText('Predict before you see').isVisible())) break;
    const prompt = await sim.locator('[role="group"] h3').innerText();
    await sim
      .getByRole('button', {
        name: prompt.includes('What does SW1 do') ? CORRECT['sw1-broadcast']! : CORRECT['pc-c-reaction']!,
      })
      .click();
    await sim.getByRole('button', { name: 'Show me' }).click();
  }
  await sim.getByRole('tab', { name: 'Device tables' }).click();
  await sim.getByRole('tab', { name: 'PC-A' }).click();
  await expect(sim.getByText('Reply from 192.168.10.10: Destination host unreachable.')).toBeVisible();
});

test('lesson page has no horizontal page scroll', async ({ page }) => {
  await page.goto('/learn/05-ethernet-arp/arp');
  await expect(page.getByTestId('simulation')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('glossary search and deep links work', async ({ page }) => {
  await page.goto('/glossary#dai');
  await expect(page.locator('#term-dai')).toBeVisible();
  await page.getByPlaceholder('Search terms…').fill('broadcast');
  await expect(page.locator('#term-broadcast-domain')).toBeVisible();
  await expect(page.locator('#term-ttl')).toHaveCount(0);
});

test('progress can be exported', async ({ page }) => {
  await page.goto('/progress');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  expect((await download).suggestedFilename()).toMatch(/^network-academy-progress-\d{4}-\d{2}-\d{2}\.json$/);
});
