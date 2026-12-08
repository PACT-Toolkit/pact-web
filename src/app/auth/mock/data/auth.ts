import { type DB } from '@/mocks/data/dbFactory';
import {
  type AuthMfaFactorResponse,
  type AuthOAuthIdentityResponse,
  type AuthPasskeyResponse,
} from '@/src/__codegen__/rest/auth';
import { MOCK_USER_ID } from '@/src/framework/helpers/environment';

export const MOCK_SESSION_TOKEN = 'mock-session-token';

export const MOCK_LOGIN_WRONG_PASSWORD = 'wrong-password';

export const MOCK_LOGIN_HTML_BLOCK_PASSWORD = 'html-block-password';

export const MOCK_UPSTREAM_BLOCK_PAGE_HTML =
  '<!DOCTYPE html><html><head><title>Just a moment...</title></head><body><h1>Checking your browser before accessing the site</h1></body></html>';

const nowUnix = (): number => Math.floor(Date.now() / 1000);

export const mockSessionExpiresAtUnix = (): number =>
  nowUnix() + 365 * 24 * 60 * 60;

export const MOCK_WEBAUTHN_CHALLENGE_B64URL =
  'bW9jay13ZWJhdXRobi1jaGFsbGVuZ2UtMDAwMDAw';
export const MOCK_WEBAUTHN_USER_HANDLE_B64URL =
  'bW9jay11c2VyLWhhbmRsZS0wMDAwMDA';

export const MOCK_WEBAUTHN_MFA_FAILING_CREDENTIAL_ID_B64URL =
  'bW9jay1tZmEtZmFpbGluZy1jcmVkZW50aWFsLWlk';

export const mockAuthMfaFactor = (
  overrides: Partial<AuthMfaFactorResponse>
): AuthMfaFactorResponse => ({
  factorId: '',
  type: 'totp',
  label: '',
  verified: false,
  createdAtUnix: nowUnix(),
  ...overrides,
});

export const mockAuthPasskey = (
  overrides: Partial<AuthPasskeyResponse>
): AuthPasskeyResponse => ({
  passkeyId: '',
  label: '',
  createdAtUnix: nowUnix(),
  lastUsedAtUnix: 0,
  ...overrides,
});

export const mockAuthIdentity = (
  overrides: Partial<AuthOAuthIdentityResponse>
): AuthOAuthIdentityResponse => ({
  provider: '',
  providerUid: '',
  connectedAtUnix: nowUnix(),
  ...overrides,
});

export type AuthRecoveryCodesState = { issued: boolean };

export const mockAuthRecoveryCodesState = (
  overrides: Partial<AuthRecoveryCodesState>
): AuthRecoveryCodesState => ({
  issued: false,
  ...overrides,
});

export const createAuthMockData = (db: DB): void => {
  db.authPasskeys.create({
    passkeyId: 'mock-passkey-1',
    label: 'MacBook Touch ID',
    createdAtUnix: nowUnix() - 14 * 24 * 60 * 60,
    lastUsedAtUnix: nowUnix() - 2 * 24 * 60 * 60,
  });

  db.authIdentities.create({
    provider: 'github',
    providerUid: MOCK_USER_ID,
    connectedAtUnix: nowUnix() - 60 * 24 * 60 * 60,
  });

  db.authRecoveryCodesState.create({ issued: false });
};
