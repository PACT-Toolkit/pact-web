import { expect, test } from '@playwright/test';

import { makeAxeBuilder } from '../../../../playwright/axe-fixture';

test.describe('Consensus console', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/consensus');
    await expect(page.getByTestId('consensus-workbench')).toBeVisible();
    await expect(
      page.getByTestId('consensus-record-card').first()
    ).toBeVisible();
  });

  test('renders seeded consensus records with votes, quorum, and latency', async ({
    page,
  }) => {
    const firstCard = page.getByTestId('consensus-record-card').first();
    await expect(firstCard).toBeVisible();
    await expect(firstCard).toContainText(/\d+% confidence/);
    await expect(firstCard).toContainText(/ms request latency/);
    await expect(firstCard).toContainText(/\d+ of \d+ judges/);
  });

  test('flagged-only toggle narrows to SPLIT / NO QUORUM / FAIL-OPEN / LOW CONFIDENCE rows', async ({
    page,
  }) => {
    const flaggedCount = page.getByTestId('consensus-flagged-count');
    await expect(flaggedCount).toBeVisible();
    const beforeText = await flaggedCount.textContent();

    await page.getByTestId('consensus-flagged-only-toggle').click();

    const cards = page.getByTestId('consensus-record-card');
    await expect(cards.first()).toBeVisible();

    const badgeTexts = await cards.allTextContents();
    for (const text of badgeTexts) {
      expect(
        /SPLIT|NO QUORUM|FAIL-OPEN|LOW CONFIDENCE/.test(text)
      ).toBeTruthy();
    }

    expect(beforeText).toBeTruthy();
  });

  test('pagination moves to a second page of records', async ({ page }) => {
    const pageInfo = page.getByTestId('consensus-page-info');
    await expect(pageInfo).toContainText('1-25 of');

    const nextButton = page.getByTestId('consensus-page-next');
    await expect(nextButton).toBeEnabled();
    await nextButton.click();

    await expect(pageInfo).toContainText('26-');

    const prevButton = page.getByTestId('consensus-page-prev');
    await expect(prevButton).toBeEnabled();
    await prevButton.click();

    await expect(pageInfo).toContainText('1-25 of');
  });

  test('raw payload toggle reveals the underlying JSON for a record', async ({
    page,
  }) => {
    const firstCard = page.getByTestId('consensus-record-card').first();
    await firstCard.getByTestId('consensus-raw-payload-toggle').click();

    await expect(
      firstCard.getByTestId('consensus-raw-payload-pane')
    ).toContainText('"consensus"');
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await makeAxeBuilder(page).analyze();
    expect(results.violations).toEqual([]);
  });
});
