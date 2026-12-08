import { http, HttpResponse, type RequestHandler } from 'msw';
import { v4 as uuidv4 } from 'uuid';

import { db } from '@/mocks/data/dbFactory';
import {
  type AuthBeginTOTPEnrollmentResponse,
  type AuthConfirmTOTPEnrollmentRequest,
  type AuthFinishPasskeyRegistrationResponse,
  type AuthListIdentitiesResponse,
  type AuthListMfaFactorsResponse,
  type AuthListPasskeysResponse,
  type AuthLoginRequest,
  type AuthPasskeyCeremonyResponse,
  type AuthRecoveryCodesResponse,
  type AuthRenamePasskeyRequest,
  type AuthSessionIntrospectionResponse,
  type AuthSessionResponse,
} from '@/src/__codegen__/rest/auth';
import { MOCK_USER_ID } from '@/src/framework/helpers/environment';

import {
  MOCK_LOGIN_HTML_BLOCK_PASSWORD,
  MOCK_LOGIN_WRONG_PASSWORD,
  MOCK_SESSION_TOKEN,
  MOCK_UPSTREAM_BLOCK_PAGE_HTML,
  MOCK_WEBAUTHN_CHALLENGE_B64URL,
  MOCK_WEBAUTHN_MFA_FAILING_CREDENTIAL_ID_B64URL,
  MOCK_WEBAUTHN_USER_HANDLE_B64URL,
  mockSessionExpiresAtUnix,
} from '../data/auth';

const bearerToken = (request: Request): string | undefined =>
  request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');

const mockSessionResponse = (): AuthSessionResponse => ({
  sessionToken: MOCK_SESSION_TOKEN,
  refreshToken: 'mock-refresh-token',
  userId: MOCK_USER_ID,
  expiresAtUnix: mockSessionExpiresAtUnix(),
  mfaRequired: false,
  mfaToken: '',
  returnTo: '',
});

const generateRecoveryCodes = (): string[] =>
  Array.from({ length: 8 }, () => uuidv4().replace(/-/g, '').slice(0, 10));

const recoveryCodesIssued = (): boolean =>
  db.authRecoveryCodesState.findFirst(() => true)?.issued ?? false;

const markRecoveryCodesIssued = (): void => {
  db.authRecoveryCodesState.update(
    () => true,
    (s) => ({ ...s, issued: true })
  );
};

export const handlers: RequestHandler[] = [
  http.post('*/v1/auth/login', async ({ request }) => {
    const body = (await request.json()) as AuthLoginRequest;
    if (body.password === MOCK_LOGIN_HTML_BLOCK_PASSWORD) {
      return new HttpResponse(MOCK_UPSTREAM_BLOCK_PAGE_HTML, {
        status: 403,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }
    if (body.password === MOCK_LOGIN_WRONG_PASSWORD) {
      return HttpResponse.json(
        { code: 'unauthenticated', error: 'invalid email or password' },
        { status: 401 }
      );
    }

    return HttpResponse.json(mockSessionResponse());
  }),

  http.post('*/v1/auth/register', () => HttpResponse.json({})),

  http.post('*/v1/auth/password-reset/request', () => HttpResponse.json({})),

  http.post('*/v1/auth/password-reset/confirm', () =>
    HttpResponse.json(mockSessionResponse())
  ),

  http.post('*/v1/auth/verify-email', () =>
    HttpResponse.json(mockSessionResponse())
  ),

  http.post('*/v1/auth/verify-email/resend', () => HttpResponse.json({})),

  http.post('*/v1/auth/mfa/verify', () =>
    HttpResponse.json(mockSessionResponse())
  ),

  http.post('*/v1/auth/mfa/passkey/begin', () =>
    HttpResponse.json({
      ceremonyId: uuidv4(),
      optionsJson: {
        publicKey: {
          challenge: MOCK_WEBAUTHN_CHALLENGE_B64URL,
          timeout: 60_000,
          userVerification: 'preferred',
        },
      },
    } satisfies AuthPasskeyCeremonyResponse)
  ),

  http.post('*/v1/auth/mfa/passkey/finish', async ({ request }) => {
    const body = (await request.json()) as {
      assertionJson?: { id?: string };
    };
    if (
      body.assertionJson?.id === MOCK_WEBAUTHN_MFA_FAILING_CREDENTIAL_ID_B64URL
    ) {
      return HttpResponse.json(
        { code: 'unauthenticated', error: 'passkey verification failed' },
        { status: 401 }
      );
    }

    return HttpResponse.json(mockSessionResponse());
  }),

  http.get('*/v1/auth/oauth/start', () =>
    HttpResponse.json({
      authorizationUrl: 'https://mock-oauth-provider.local/authorize',
      state: 'mock-oauth-state',
    })
  ),

  http.post('*/v1/auth/oauth/callback/:provider', () =>
    HttpResponse.json(mockSessionResponse())
  ),

  http.get('*/v1/auth/session', ({ request }) => {
    const token = bearerToken(request);
    if (token !== MOCK_SESSION_TOKEN) {
      return HttpResponse.json({
        valid: false,
        userId: '',
        expiresAtUnix: 0,
      } satisfies AuthSessionIntrospectionResponse);
    }

    return HttpResponse.json({
      valid: true,
      userId: MOCK_USER_ID,
      expiresAtUnix: mockSessionExpiresAtUnix(),
    } satisfies AuthSessionIntrospectionResponse);
  }),

  http.post('*/v1/auth/logout', () => HttpResponse.json({})),

  http.post('*/v1/auth/session/refresh', ({ request }) => {
    if (!request.headers.get('x-pact-refresh-token')) {
      return HttpResponse.json(
        { code: 'unauthenticated', error: 'missing refresh token' },
        { status: 401 }
      );
    }

    return HttpResponse.json(mockSessionResponse());
  }),

  http.get('*/v1/auth/identities', () =>
    HttpResponse.json({
      identities: db.authIdentities.getAll(),
    } satisfies AuthListIdentitiesResponse)
  ),

  http.delete('*/v1/auth/identities/:provider', ({ params }) => {
    const { provider } = params as { provider: string };
    db.authIdentities.delete((i) => i.provider === provider);

    return HttpResponse.json({});
  }),

  http.post('*/v1/auth/totp/enroll/begin', () => {
    const factor = db.authMfaFactors.create({
      factorId: uuidv4(),
      type: 'totp',
      label: 'Authenticator app',
      verified: false,
    });

    return HttpResponse.json({
      factorId: factor.factorId,
      secret: 'MOCKSECRETMOCKSECRETMOCK',
      otpauthUrl:
        'otpauth://totp/PACT:mock-user?secret=MOCKSECRETMOCKSECRETMOCK&issuer=PACT',
    } satisfies AuthBeginTOTPEnrollmentResponse);
  }),

  http.post('*/v1/auth/totp/enroll/confirm', async ({ request }) => {
    const body = (await request.json()) as AuthConfirmTOTPEnrollmentRequest;
    db.authMfaFactors.update(
      (f) => f.factorId === body.factorId,
      (f) => ({ ...f, verified: true })
    );
    markRecoveryCodesIssued();

    return HttpResponse.json({
      recoveryCodes: generateRecoveryCodes(),
    } satisfies AuthRecoveryCodesResponse);
  }),

  http.get('*/v1/auth/mfa/factors', () =>
    HttpResponse.json({
      factors: db.authMfaFactors.getAll(),
    } satisfies AuthListMfaFactorsResponse)
  ),

  http.delete('*/v1/auth/mfa/factors/:factorId', ({ params }) => {
    const { factorId } = params as { factorId: string };
    db.authMfaFactors.delete((f) => f.factorId === factorId);

    return HttpResponse.json({});
  }),

  http.post('*/v1/auth/mfa/recovery-codes', () => {
    markRecoveryCodesIssued();

    return HttpResponse.json({
      recoveryCodes: generateRecoveryCodes(),
    } satisfies AuthRecoveryCodesResponse);
  }),

  http.post('*/v1/auth/passkeys/register/begin', () =>
    HttpResponse.json({
      ceremonyId: uuidv4(),
      optionsJson: {
        publicKey: {
          rp: { name: 'PACT' },
          user: {
            id: MOCK_WEBAUTHN_USER_HANDLE_B64URL,
            name: 'mock@pact.dev',
            displayName: 'Ada Lovelace',
          },
          challenge: MOCK_WEBAUTHN_CHALLENGE_B64URL,
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          timeout: 60_000,
          attestation: 'none',
        },
      },
    } satisfies AuthPasskeyCeremonyResponse)
  ),

  http.post('*/v1/auth/passkeys/register/finish', () => {
    const passkey = db.authPasskeys.create({
      passkeyId: uuidv4(),
      label: 'New passkey',
      lastUsedAtUnix: 0,
    });

    const alreadyIssued = recoveryCodesIssued();
    if (!alreadyIssued) markRecoveryCodesIssued();

    return HttpResponse.json({
      credentialId: passkey.passkeyId,
      ...(alreadyIssued ? {} : { recoveryCodes: generateRecoveryCodes() }),
    } satisfies AuthFinishPasskeyRegistrationResponse);
  }),

  http.post('*/v1/auth/passkeys/login/begin', () =>
    HttpResponse.json({
      ceremonyId: uuidv4(),
      optionsJson: {
        publicKey: {
          challenge: MOCK_WEBAUTHN_CHALLENGE_B64URL,
          timeout: 60_000,
          userVerification: 'preferred',
        },
      },
    } satisfies AuthPasskeyCeremonyResponse)
  ),

  http.post('*/v1/auth/passkeys/login/finish', () =>
    HttpResponse.json(mockSessionResponse())
  ),

  http.get('*/v1/auth/passkeys', () =>
    HttpResponse.json({
      passkeys: db.authPasskeys.getAll(),
    } satisfies AuthListPasskeysResponse)
  ),

  http.patch('*/v1/auth/passkeys/:passkeyId', async ({ params, request }) => {
    const { passkeyId } = params as { passkeyId: string };
    const body = (await request.json()) as AuthRenamePasskeyRequest;
    db.authPasskeys.update(
      (p) => p.passkeyId === passkeyId,
      (p) => ({ ...p, label: body.label ?? p.label })
    );

    return HttpResponse.json({});
  }),

  http.delete('*/v1/auth/passkeys/:passkeyId', ({ params }) => {
    const { passkeyId } = params as { passkeyId: string };
    db.authPasskeys.delete((p) => p.passkeyId === passkeyId);

    return HttpResponse.json({});
  }),
];
