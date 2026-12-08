import { expect, test } from '@playwright/test';

import { makeAxeBuilder } from '../../../../playwright/axe-fixture';

test.describe('Audit activity log', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/audit');
    await expect(page.getByTestId('audit-workbench')).toBeVisible();
    await expect(page.getByTestId('audit-row').first()).toBeVisible();
  });

  test('renders seeded rows across topics by default', async ({ page }) => {
    const rows = page.getByTestId('audit-row');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThan(1);
  });

  test('pact.auth topic shows seeded auth events with human labels', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.auth');

    const rowList = page.getByTestId('audit-row-list');
    await expect(rowList).toBeVisible();
    await expect(rowList).toContainText('Login succeeded');
    await expect(rowList).toContainText('Login failed');
  });

  test('pact.account topic shows seeded consent and erasure events', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.account');

    const rowList = page.getByTestId('audit-row-list');
    await expect(rowList).toBeVisible();
    await expect(rowList).toContainText('Consent recorded');
    await expect(rowList).toContainText('Erasure requested (GDPR)');
  });

  test('pact.files topic shows seeded upload lifecycle events', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.files');

    const rowList = page.getByTestId('audit-row-list');
    await expect(rowList).toBeVisible();
    await expect(rowList).toContainText('File ready');
    await expect(rowList).toContainText('incident-report.pdf');
  });

  test('pact.policy topic honestly resolves to empty, not an error', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.policy');

    await expect(page.getByTestId('audit-empty-state')).toContainText(
      "pact.policy events aren't recorded"
    );
    await expect(page.getByTestId('audit-row')).toHaveCount(0);
  });

  test('expanding a row shows the raw JSON payload', async ({ page }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.auth');

    const firstRow = page.getByTestId('audit-row').first();
    await firstRow.getByTestId('audit-row-toggle').click();

    await expect(firstRow.getByTestId('audit-row-raw-payload')).toContainText(
      'event_id'
    );
  });

  test('a pact.decisions row surfaces request latency once expanded', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.decisions');

    const firstRow = page.getByTestId('audit-row').first();
    await firstRow.getByTestId('audit-row-toggle').click();

    await expect(firstRow.getByTestId('audit-decision-latency')).toContainText(
      /\d+ ms/
    );
  });

  test('an expanded blocked pact.decisions row shows controls, stages, per-layer timings and the rule pack', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.decisions');

    const blockedRow = page
      .getByTestId('audit-row')
      .filter({ has: page.getByTestId('audit-decision-stage-strip') })
      .first();
    await expect(blockedRow).toBeVisible();

    await expect(
      blockedRow.getByTestId('audit-decision-stage-strip')
    ).toContainText(/\d+ ms/);

    await blockedRow.getByTestId('audit-row-toggle').click();

    await expect(
      blockedRow.getByTestId('audit-decision-controls')
    ).toContainText('OWASP LLM0');
    await expect(blockedRow.getByTestId('audit-decision-stages')).toContainText(
      'policy'
    );
    await expect(blockedRow.getByTestId('audit-decision-pack')).toContainText(
      'pact-core@1.4.0'
    );
  });

  test('an expanded allow pact.decisions row shows per-layer timings', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.decisions');

    const allowRow = page
      .getByTestId('audit-row')
      .filter({ hasText: 'req-classifier-00' })
      .first();
    await expect(allowRow).toContainText('ALLOW');
    await allowRow.getByTestId('audit-row-toggle').click();

    await expect(
      allowRow.getByTestId('audit-decision-layer-timings')
    ).toContainText(/Classifier \d+ ms/);
  });

  test('the control filter narrows the list and asks for both halves', async ({
    page,
  }) => {
    await page.getByTestId('audit-topic-select').selectOption('pact.decisions');
    const rows = page.getByTestId('audit-row');
    await expect(rows.first()).toBeVisible();
    const unfiltered = await rows.count();

    await page
      .getByTestId('audit-control-framework-select')
      .selectOption('owasp_llm_top10');
    await expect(page.getByTestId('audit-control-filter-hint')).toHaveText(
      'Set both framework and control id'
    );
    await expect(rows).toHaveCount(unfiltered);

    await page.getByTestId('audit-control-id-input').fill('LLM02');
    await expect(page.getByTestId('audit-control-filter-hint')).toHaveCount(0);
    await expect.poll(async () => rows.count()).toBeLessThan(unfiltered);

    const first = rows.first();
    await first.getByTestId('audit-row-toggle').click();
    await expect(first.getByTestId('audit-decision-controls')).toContainText(
      'OWASP LLM02'
    );
  });

  test('has no accessibility violations', async ({ page }) => {
    const results = await makeAxeBuilder(page).analyze();
    expect(results.violations).toEqual([]);
  });
});
