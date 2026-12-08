import { expect, test, type Locator, type Page } from '@playwright/test';
import * as OTPAuth from 'otpauth';

import { readLatestResetToken } from './lib/mail';
import {
  requestPasswordResetForEmail,
  seedVerifiedUserWithCredentials,
} from './lib/seed';

const visibleTestId = (page: Page, id: string): Locator =>
  page.locator(`[data-testid="${id}"]:visible`);

type Identity = { email: string; password: string; displayName: string };

const freshIdentity = (): Identity => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    email: `playwright-reset-mfa-${suffix}@example.test`,
    password: 'PlaywrightReset!2024',
    displayName: 'Playwright Reset MFA',
  };
};

const completePasswordReset = async (
  page: Page,
  token: string,
  newPassword: string
): Promise<void> => {
  await page.goto(`/reset-password?token=${encodeURIComponent(token)}`);
  await page.locator('#password').fill(newPassword);
  await page.locator('#confirmPassword').fill(newPassword);
  await page.getByRole('button', { name: /reset password/i }).click();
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

const enrollTotpFromSettings = async (
  page: Page,
  identity: Identity
): Promise<{ secret: string; otpauthUrl: string }> => {
  await page.goto('/login');
  await page.locator('#email').fill(identity.email);
  await page.locator('#password').fill(identity.password);
  await page.getByRole('button', { name: /sign in with password/i }).click();
  await page.waitForURL('**/dashboard');

  await page.goto('/settings/security');
  await page.waitForLoadState('networkidle');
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

  await expect(
    page.locator(
      '[data-testid="totp-enroll-panel"][data-stage="recovery"]:visible'
    )
  ).toBeVisible();
  await visibleTestId(page, 'totp-enroll-done').click();

  return { secret, otpauthUrl };
};

test.describe('Password reset MFA step-up', () => {
  test('user without MFA resets their password and lands straight on the dashboard', async ({
    page,
  }) => {
    const identity = freshIdentity();
    await seedVerifiedUserWithCredentials(identity);

    await requestPasswordResetForEmail(identity.email);
    const token = await readLatestResetToken(identity.email);

    const newPassword = 'PlaywrightResetDone!2024';
    await completePasswordReset(page, token, newPassword);

    await page.waitForURL('**/dashboard');
  });

  test('enrolled user completing a reset is routed to /login/mfa and only gets a session after verifying', async ({
    page,
    context,
  }) => {
    const identity = freshIdentity();
    await seedVerifiedUserWithCredentials(identity);

    const { secret, otpauthUrl } = await enrollTotpFromSettings(page, identity);

    await context.clearCookies();

    await requestPasswordResetForEmail(identity.email);
    const token = await readLatestResetToken(identity.email);

    const newPassword = 'PlaywrightResetDone!2024';
    await completePasswordReset(page, token, newPassword);

    await page.waitForURL('**/login/mfa');
    await expect(page).not.toHaveURL(/\/dashboard/);

    const code = computeTotpCode(otpauthUrl, secret);
    await visibleTestId(page, 'mfa-code-input').fill(code);
    await visibleTestId(page, 'mfa-verify').click();

    await page.waitForURL('**/dashboard');
  });
});
