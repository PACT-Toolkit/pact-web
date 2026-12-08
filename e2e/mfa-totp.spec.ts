import { URL } from 'node:url';

import { expect, test, type Locator, type Page } from '@playwright/test';
import * as OTPAuth from 'otpauth';

import { resetMfaState, TEST_USER } from './lib/seed';

const visibleTestId = (page: Page, id: string): Locator =>
  page.locator(`[data-testid="${id}"]:visible`);

const fillPasswordLoginForm = async (page: Page): Promise<void> => {
  await page.locator('#email').fill(TEST_USER.email);
  await page.locator('#password').fill(TEST_USER.password);
};

const signInWithPassword = async (page: Page): Promise<void> => {
  await page.goto('/login');
  await fillPasswordLoginForm(page);
  await page.getByRole('button', { name: /sign in with password/i }).click();
};

type EnrolledFactor = {
  secret: string;
  otpauthUrl: string;
  recoveryCodes: string[];
};

const enrollTotpFromSettings = async (page: Page): Promise<EnrolledFactor> => {
  await page.goto('/settings/security');
  await visibleTestId(page, 'totp-add').click();
  await visibleTestId(page, 'totp-begin').click();

  const secret = (
    await visibleTestId(page, 'totp-secret').textContent()
  )?.trim();
  const rawOtpauth = (
    await visibleTestId(page, 'totp-otpauth-url').textContent()
  )?.trim();
  const otpauthUrl = rawOtpauth?.replace(/^.*?(otpauth:\/\/)/, '$1');
  if (!secret || !otpauthUrl) {
    throw new Error('enrollTotpFromSettings: pact-auth returned no secret');
  }

  const code = computeTotpCode(otpauthUrl, secret);
  await visibleTestId(page, 'totp-code-input').fill(code);
  await visibleTestId(page, 'totp-verify').click();

  const recoveryPanel = page.locator(
    '[data-testid="totp-enroll-panel"][data-stage="recovery"]:visible'
  );
  const firstRecoveryItem = recoveryPanel
    .getByTestId('totp-recovery-codes')
    .locator('li')
    .first();
  await expect(firstRecoveryItem).toBeVisible();
  const recoveryCodes = await recoveryPanel
    .getByTestId('totp-recovery-codes')
    .locator('li')
    .allTextContents();

  await visibleTestId(page, 'totp-enroll-done').click();

  return { secret, otpauthUrl, recoveryCodes };
};

const computeTotpCode = (
  otpauthUrl: string,
  fallbackSecret: string
): string => {
  try {
    const parsed = new URL(otpauthUrl);
    const params = parsed.searchParams;
    const secret = params.get('secret') ?? fallbackSecret;

    return new OTPAuth.TOTP({
      secret: OTPAuth.Secret.fromBase32(secret),
      algorithm: (params.get('algorithm') ?? 'SHA1').toUpperCase(),
      digits: Number(params.get('digits') ?? 6),
      period: Number(params.get('period') ?? 30),
    }).generate();
  } catch {
    return new OTPAuth.TOTP({
      secret: OTPAuth.Secret.fromBase32(fallbackSecret),
    }).generate();
  }
};

test.describe('MFA TOTP enrollment', () => {
  test.beforeEach(async () => {
    await resetMfaState();
  });

  test('user enrolls a TOTP factor and sees recovery codes', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.locator('#email').fill(TEST_USER.email);
    await page.locator('#password').fill(TEST_USER.password);
    await page.getByRole('button', { name: /sign in with password/i }).click();
    await page.waitForURL('**/dashboard');

    await page.goto('/settings/security');
    await expect(visibleTestId(page, 'totp-add')).toBeVisible();

    await visibleTestId(page, 'totp-add').click();
    await visibleTestId(page, 'totp-begin').click();

    const verifyPanel = page.locator(
      '[data-testid="totp-enroll-panel"][data-stage="verify"]:visible'
    );
    await expect(verifyPanel).toBeVisible();

    const secret = (
      await visibleTestId(page, 'totp-secret').textContent()
    )?.trim();
    const rawOtpauthText = (
      await visibleTestId(page, 'totp-otpauth-url').textContent()
    )?.trim();
    const otpauthUrl = rawOtpauthText?.replace(/^.*?(otpauth:\/\/)/, '$1');
    expect(secret, 'pact-auth returned an empty TOTP secret').toBeTruthy();
    expect(otpauthUrl, 'pact-auth returned an empty otpauth URL').toMatch(
      /^otpauth:\/\//
    );

    const code = computeTotpCode(otpauthUrl!, secret!);
    await visibleTestId(page, 'totp-code-input').fill(code);
    await visibleTestId(page, 'totp-verify').click();

    const recoveryPanel = page.locator(
      '[data-testid="totp-enroll-panel"][data-stage="recovery"]:visible'
    );
    await expect(recoveryPanel).toBeVisible();

    const recoveryItems = recoveryPanel
      .getByTestId('totp-recovery-codes')
      .locator('li');
    await expect(recoveryItems.first()).toBeVisible();
    expect(await recoveryItems.count()).toBeGreaterThan(0);

    await visibleTestId(page, 'totp-enroll-done').click();

    await expect(
      page.getByText(/authenticator app \(totp\)/i).first()
    ).toBeVisible();
    await expect(visibleTestId(page, 'totp-add')).toHaveCount(0);
  });

  test('rejects a wrong code without consuming the enrollment', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.locator('#email').fill(TEST_USER.email);
    await page.locator('#password').fill(TEST_USER.password);
    await page.getByRole('button', { name: /sign in with password/i }).click();
    await page.waitForURL('**/dashboard');

    await page.goto('/settings/security');
    await expect(visibleTestId(page, 'totp-add')).toBeVisible();

    await visibleTestId(page, 'totp-add').click();
    await visibleTestId(page, 'totp-begin').click();
    await expect(
      page.locator(
        '[data-testid="totp-enroll-panel"][data-stage="verify"]:visible'
      )
    ).toBeVisible();

    await visibleTestId(page, 'totp-code-input').fill('000000');
    await visibleTestId(page, 'totp-verify').click();

    await expect(visibleTestId(page, 'totp-error')).toBeVisible();
    await expect(
      page.locator(
        '[data-testid="totp-enroll-panel"][data-stage="verify"]:visible'
      )
    ).toBeVisible();
  });
});

test.describe('MFA TOTP login step-up', () => {
  test.beforeEach(async () => {
    await resetMfaState();
  });

  test('user with verified TOTP must enter a 6-digit code at sign-in', async ({
    page,
    context,
  }) => {
    await signInWithPassword(page);
    await page.waitForURL('**/dashboard');

    const { secret, otpauthUrl } = await enrollTotpFromSettings(page);

    await context.clearCookies();

    await signInWithPassword(page);
    await page.waitForURL('**/login/mfa');

    const code = computeTotpCode(otpauthUrl, secret);
    await visibleTestId(page, 'mfa-code-input').fill(code);
    await visibleTestId(page, 'mfa-verify').click();

    await page.waitForURL('**/dashboard');
  });

  test('wrong code stays on /login/mfa with an error', async ({
    page,
    context,
  }) => {
    await signInWithPassword(page);
    await page.waitForURL('**/dashboard');

    await enrollTotpFromSettings(page);

    await context.clearCookies();

    await signInWithPassword(page);
    await page.waitForURL('**/login/mfa');

    await visibleTestId(page, 'mfa-code-input').fill('000000');
    await visibleTestId(page, 'mfa-verify').click();

    await expect(page).toHaveURL(/\/login\/mfa$/);
    await expect(page.getByRole('alert').first()).toBeVisible();
  });

  test('recovery code is accepted as a fallback at sign-in', async ({
    page,
    context,
  }) => {
    await signInWithPassword(page);
    await page.waitForURL('**/dashboard');

    const { recoveryCodes } = await enrollTotpFromSettings(page);
    expect(
      recoveryCodes.length,
      'enrollment must surface at least one recovery code'
    ).toBeGreaterThan(0);

    await context.clearCookies();

    await signInWithPassword(page);
    await page.waitForURL('**/login/mfa');

    await visibleTestId(page, 'mfa-toggle-mode').click();
    await visibleTestId(page, 'mfa-code-input').fill(recoveryCodes[0]!);
    await visibleTestId(page, 'mfa-verify').click();

    await page.waitForURL('**/dashboard');
  });
});
