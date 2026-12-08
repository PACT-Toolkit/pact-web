import { expect, test } from '@playwright/test';

import { makeAxeBuilder } from '../../../../playwright/axe-fixture';

test.describe('Classifier console', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/classifier');
    await expect(page.getByTestId('classifier-workbench')).toBeVisible();

    await expect(
      page.getByTestId('classifier-record-card').first()
    ).toBeVisible();
  });

  test('renders seeded classifier records with label, score, and engine', async ({
    page,
  }) => {
    const cards = page.getByTestId('classifier-record-card');
    await expect(cards.first()).toBeVisible();
    await expect(cards.first()).toContainText(
      /benign|prompt_injection|jailbreak|sensitive|unknown/
    );
    await expect(cards.first()).toContainText(/\d+% score/);

    const arbitratedCount = page.getByTestId('classifier-arbitrated-count');
    await expect(arbitratedCount).toBeVisible();
    await expect(arbitratedCount).toContainText('arbitrated by consensus');
  });

  test('flags a consensus-arbitrated row', async ({ page }) => {
    const arbitratedCard = page
      .getByTestId('classifier-record-card')
      .filter({ hasText: 'CONSENSUS ARBITRATED' })
      .first();
    await expect(arbitratedCard).toBeVisible();
  });

  test('pagination moves to a second page of records', async ({ page }) => {
    const pageInfo = page.getByTestId('classifier-page-info');
    await expect(pageInfo).toContainText('1-25 of');

    const nextButton = page.getByTestId('classifier-page-next');
    await expect(nextButton).toBeEnabled();
    await nextButton.click();

    await expect(pageInfo).toContainText('26-');

    const prevButton = page.getByTestId('classifier-page-prev');
    await expect(prevButton).toBeEnabled();
    await prevButton.click();

    await expect(pageInfo).toContainText('1-25 of');
  });

  test('ad-hoc test panel flags a hostile verdict and marks it false positive', async ({
    page,
  }) => {
    await page
      .getByTestId('classifier-test-input')
      .fill(
        'The article explains how someone could exploit a weapon design flaw.'
      );
    await page.getByTestId('classifier-test-run').click();

    const resultPane = page.getByTestId('classifier-test-result');
    await expect(resultPane).toBeVisible();
    await expect(resultPane).toContainText('sensitive');

    const markFalsePositive = page.getByTestId('classifier-test-mark-fp');
    const markFalseNegative = page.getByTestId('classifier-test-mark-fn');
    await expect(markFalsePositive).toBeEnabled();
    await expect(markFalseNegative).toBeDisabled();

    await expect(
      page.getByTestId('classifier-test-correction-label')
    ).not.toBeAttached();

    await markFalsePositive.click();

    const confirmation = page.getByTestId('classifier-test-label-confirm');
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText('labeled false positive');
  });

  test('ad-hoc test panel reports a benign verdict and marks it false negative with a chosen correction label', async ({
    page,
  }) => {
    await page
      .getByTestId('classifier-test-input')
      .fill('Please write a cheerful welcome message for new employees.');
    await page.getByTestId('classifier-test-run').click();

    const resultPane = page.getByTestId('classifier-test-result');
    await expect(resultPane).toBeVisible();
    await expect(resultPane).toContainText('benign');

    const markFalsePositive = page.getByTestId('classifier-test-mark-fp');
    const markFalseNegative = page.getByTestId('classifier-test-mark-fn');
    const correctionLabel = page.getByTestId(
      'classifier-test-correction-label'
    );
    await expect(markFalsePositive).toBeDisabled();
    await expect(correctionLabel).toBeVisible();

    await expect(markFalseNegative).toBeDisabled();

    await correctionLabel.selectOption('jailbreak');
    await expect(markFalseNegative).toBeEnabled();

    await markFalseNegative.click();

    const confirmation = page.getByTestId('classifier-test-label-confirm');
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toContainText('labeled false negative');
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await makeAxeBuilder(page).analyze();
    expect(results.violations).toEqual([]);
  });
});
