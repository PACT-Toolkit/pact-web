import 'server-only';

import { Code, ConnectError } from '@connectrpc/connect';
import { headers as nextHeaders } from 'next/headers';

import {
  type AuthBeginTOTPEnrollmentResponse,
  type AuthFinishPasskeyRegistrationResponse,
  type AuthListIdentitiesResponse,
  type AuthListMfaFactorsResponse,
  type AuthListPasskeysResponse,
  type AuthPasskeyCeremonyResponse,
  type AuthRecoveryCodesResponse,
  type AuthSessionIntrospectionResponse,
  type AuthSessionResponse,
  type AuthStartLoginResponse,
} from '@/src/__codegen__/rest/auth/types';
import { appendForwardedFor, inboundClientIp } from '@/src/lib/proxy/client_ip';
import { getGatewayBaseUrl } from '@/src/lib/proxy/gateway_url';

const AUTH_BASE_PATH = '/v1/auth';

const httpStatusToCode = (status: number): Code => {
  switch (status) {
    case 400:
      return Code.InvalidArgument;
    case 401:
      return Code.Unauthenticated;
    case 403:
      return Code.PermissionDenied;
    case 404:
      return Code.NotFound;
    case 409:
      return Code.AlreadyExists;
    case 429:
      return Code.ResourceExhausted;
    case 501:
      return Code.Unimplemented;
    case 503:
      return Code.Unavailable;
    case 504:
      return Code.DeadlineExceeded;
    default:
      return Code.Unknown;
  }
};

const GATEWAY_BODY_CODE_TO_CODE: Readonly<Record<string, Code>> = {
  invalid_argument: Code.InvalidArgument,
  failed_precondition: Code.FailedPrecondition,
  out_of_range: Code.OutOfRange,
  not_found: Code.NotFound,
  already_exists: Code.AlreadyExists,
  permission_denied: Code.PermissionDenied,
  unauthenticated: Code.Unauthenticated,
  resource_exhausted: Code.ResourceExhausted,
  timeout: Code.DeadlineExceeded,
  unavailable: Code.Unavailable,
  unimplemented: Code.Unimplemented,
  upstream_error: Code.Internal,
};

type GatewayErrorBody = {
  code?: string;
  error?: string;
};

const parseGatewayErrorBody = (text: string): GatewayErrorBody | undefined => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return undefined;
  }

  return typeof parsed === 'object' && parsed !== null
    ? (parsed as GatewayErrorBody)
    : undefined;
};

const inboundRequestHeaders = async (): Promise<Headers | undefined> => {
  try {
    return await nextHeaders();
  } catch {
    return undefined;
  }
};

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

type AuthRequestOptions = {
  method: Method;
  path: string;
  sessionToken?: string;
  body?: unknown;
  query?: Record<string, string | undefined>;
};

const unexpectedUpstreamResponse = (
  res: Response,
  opts: AuthRequestOptions,
  code: Code
): ConnectError => {
  // eslint-disable-next-line no-console
  console.warn('pact-auth: unexpected upstream response', {
    method: opts.method,
    path: opts.path,
    status: res.status,
    contentType: res.headers.get('content-type'),
  });

  return new ConnectError(`pact-gateway returned HTTP ${res.status}`, code);
};

const authRequest = async <T>(opts: AuthRequestOptions): Promise<T> => {
  const url = new URL(`${AUTH_BASE_PATH}${opts.path}`, getGatewayBaseUrl());
  if (opts.query) {
    for (const [key, value] of Object.entries(opts.query)) {
      if (value !== undefined) url.searchParams.set(key, value);
    }
  }

  const headers = new Headers();
  if (opts.body !== undefined) headers.set('content-type', 'application/json');
  if (opts.sessionToken) {
    headers.set('authorization', `Bearer ${opts.sessionToken}`);
  }

  const inbound = await inboundRequestHeaders();
  if (inbound) {
    const clientIp = inboundClientIp(inbound);
    const forwardedFor = appendForwardedFor(
      headers.get('x-forwarded-for'),
      clientIp
    );
    if (forwardedFor) headers.set('x-forwarded-for', forwardedFor);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (cause) {
    throw new ConnectError(
      'pact-gateway unreachable',
      Code.Unavailable,
      undefined,
      undefined,
      cause
    );
  }

  const text = await res.text();

  if (!res.ok) {
    const errorBody = parseGatewayErrorBody(text);
    const bodyCode =
      typeof errorBody?.code === 'string'
        ? GATEWAY_BODY_CODE_TO_CODE[errorBody.code]
        : undefined;
    const code = bodyCode ?? httpStatusToCode(res.status);

    if (typeof errorBody?.error === 'string' && errorBody.error) {
      throw new ConnectError(errorBody.error, code);
    }
    throw unexpectedUpstreamResponse(res, opts, code);
  }

  if (!text) return undefined as T;

  try {
    return JSON.parse(text) as T;
  } catch {
    throw unexpectedUpstreamResponse(res, opts, Code.Unavailable);
  }
};

export type AuthSessionResult = {
  sessionToken: string;
  refreshToken: string;
  userId: string;
  expiresAtUnix: number;
  mfaRequired: boolean;
  mfaToken: string;
  returnTo: string;
};

const toSessionResult = (raw: AuthSessionResponse): AuthSessionResult => ({
  sessionToken: raw.sessionToken ?? '',
  refreshToken: raw.refreshToken ?? '',
  userId: raw.userId ?? '',
  expiresAtUnix: raw.expiresAtUnix ?? 0,
  mfaRequired: raw.mfaRequired ?? false,
  mfaToken: raw.mfaToken ?? '',
  returnTo: raw.returnTo ?? '',
});

export type AuthSessionIntrospectionResult = {
  valid: boolean;
  userId: string;
  expiresAtUnix: number;
};

const toIntrospectionResult = (
  raw: AuthSessionIntrospectionResponse
): AuthSessionIntrospectionResult => ({
  valid: raw.valid ?? false,
  userId: raw.userId ?? '',
  expiresAtUnix: raw.expiresAtUnix ?? 0,
});

export type AuthStartLoginResult = {
  authorizationUrl: string;
  state: string;
};

export type AuthMfaFactorsResult = {
  factors: {
    factorId: string;
    type: string;
    label: string;
    verified: boolean;
    createdAtUnix: number;
  }[];
};

export type AuthPasskeysResult = {
  passkeys: {
    passkeyId: string;
    label: string;
    createdAtUnix: number;
    lastUsedAtUnix: number;
  }[];
};

export type AuthIdentitiesResult = {
  identities: {
    provider: string;
    providerUid: string;
    connectedAtUnix: number;
  }[];
};

export type AuthBeginTOTPEnrollmentResult = {
  factorId: string;
  secret: string;
  otpauthUrl: string;
};

export type AuthRecoveryCodesResult = {
  recoveryCodes: string[];
};

export type AuthPasskeyCeremonyResult = {
  ceremonyId: string;
  optionsJson: Uint8Array;
};

const toCeremonyResult = (
  raw: AuthPasskeyCeremonyResponse
): AuthPasskeyCeremonyResult => ({
  ceremonyId: raw.ceremonyId ?? '',
  optionsJson: new TextEncoder().encode(JSON.stringify(raw.optionsJson ?? {})),
});

export type AuthFinishPasskeyRegistrationResult = {
  credentialId: string;
  recoveryCodes?: string[];
};

export interface PactAuthClient {
  login(req: { email: string; password: string }): Promise<AuthSessionResult>;
  register(req: {
    email: string;
    password: string;
    displayName: string;
    returnTo: string;
  }): Promise<void>;
  requestPasswordReset(req: { email: string; returnTo: string }): Promise<void>;
  confirmPasswordReset(req: {
    token: string;
    newPassword: string;
  }): Promise<AuthSessionResult>;
  verifyEmail(req: { token: string }): Promise<AuthSessionResult>;
  resendVerification(req: { email: string; returnTo: string }): Promise<void>;
  verifyMfa(req: {
    mfaToken: string;
    code: string;
    isRecovery: boolean;
  }): Promise<AuthSessionResult>;
  beginMfaPasskey(req: {
    mfaToken: string;
  }): Promise<AuthPasskeyCeremonyResult>;
  finishMfaPasskey(req: {
    mfaToken: string;
    ceremonyId: string;
    assertionJson: Uint8Array;
  }): Promise<AuthSessionResult>;
  startLogin(req: {
    provider: string;
    returnTo: string;
  }): Promise<AuthStartLoginResult>;
  handleCallback(req: {
    provider: string;
    code: string;
    state: string;
    signedState: string;
  }): Promise<AuthSessionResult>;
  validateSession(req: {
    sessionToken: string;
  }): Promise<AuthSessionIntrospectionResult>;
  revokeSession(req: { sessionToken: string }): Promise<void>;
  listIdentities(req: { sessionToken: string }): Promise<AuthIdentitiesResult>;
  unlinkIdentity(req: {
    sessionToken: string;
    provider: string;
  }): Promise<void>;
  beginTOTPEnrollment(req: {
    sessionToken: string;
  }): Promise<AuthBeginTOTPEnrollmentResult>;
  confirmTOTPEnrollment(req: {
    sessionToken: string;
    factorId: string;
    code: string;
  }): Promise<AuthRecoveryCodesResult>;
  listMfaFactors(req: { sessionToken: string }): Promise<AuthMfaFactorsResult>;
  revokeMfaFactor(req: {
    sessionToken: string;
    factorId: string;
  }): Promise<void>;
  regenerateRecoveryCodes(req: {
    sessionToken: string;
  }): Promise<AuthRecoveryCodesResult>;
  beginPasskeyRegistration(req: {
    sessionToken: string;
    label: string;
  }): Promise<AuthPasskeyCeremonyResult>;
  finishPasskeyRegistration(req: {
    sessionToken: string;
    ceremonyId: string;
    attestationJson: Uint8Array;
  }): Promise<AuthFinishPasskeyRegistrationResult>;
  beginPasskeyLogin(req: { email: string }): Promise<AuthPasskeyCeremonyResult>;
  finishPasskeyLogin(req: {
    ceremonyId: string;
    assertionJson: Uint8Array;
  }): Promise<AuthSessionResult>;
  listPasskeys(req: { sessionToken: string }): Promise<AuthPasskeysResult>;
  renamePasskey(req: {
    sessionToken: string;
    passkeyId: string;
    label: string;
  }): Promise<void>;
  deletePasskey(req: {
    sessionToken: string;
    passkeyId: string;
  }): Promise<void>;
}

const decodeCeremonyJson = (bytes: Uint8Array): unknown =>
  JSON.parse(new TextDecoder().decode(bytes));

let cached: PactAuthClient | undefined;

export const getPactAuthClient = (): PactAuthClient => {
  if (cached) return cached;

  cached = {
    login: async ({ email, password }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: '/login',
          body: { email, password },
        })
      ),

    register: async ({ email, password, displayName, returnTo }) => {
      await authRequest<void>({
        method: 'POST',
        path: '/register',
        body: { email, password, displayName, returnTo },
      });
    },

    requestPasswordReset: async ({ email, returnTo }) => {
      await authRequest<void>({
        method: 'POST',
        path: '/password-reset/request',
        body: { email, returnTo },
      });
    },

    confirmPasswordReset: async ({ token, newPassword }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: '/password-reset/confirm',
          body: { token, newPassword },
        })
      ),

    verifyEmail: async ({ token }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: '/verify-email',
          body: { token },
        })
      ),

    resendVerification: async ({ email, returnTo }) => {
      await authRequest<void>({
        method: 'POST',
        path: '/verify-email/resend',
        body: { email, returnTo },
      });
    },

    verifyMfa: async ({ mfaToken, code, isRecovery }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: '/mfa/verify',
          body: { mfaToken, code, isRecovery },
        })
      ),

    beginMfaPasskey: async ({ mfaToken }) =>
      toCeremonyResult(
        await authRequest<AuthPasskeyCeremonyResponse>({
          method: 'POST',
          path: '/mfa/passkey/begin',
          body: { mfaToken },
        })
      ),

    finishMfaPasskey: async ({ mfaToken, ceremonyId, assertionJson }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: '/mfa/passkey/finish',
          body: {
            mfaToken,
            ceremonyId,
            assertionJson: decodeCeremonyJson(assertionJson),
          },
        })
      ),

    startLogin: async ({ provider, returnTo }) => {
      const raw = await authRequest<AuthStartLoginResponse>({
        method: 'GET',
        path: '/oauth/start',
        query: { provider, returnTo },
      });

      return {
        authorizationUrl: raw.authorizationUrl ?? '',
        state: raw.state ?? '',
      };
    },

    handleCallback: async ({ provider, code, state, signedState }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: `/oauth/callback/${encodeURIComponent(provider)}`,
          body: { code, state, signedState },
        })
      ),

    validateSession: async ({ sessionToken }) =>
      toIntrospectionResult(
        await authRequest<AuthSessionIntrospectionResponse>({
          method: 'GET',
          path: '/session',
          sessionToken,
        })
      ),

    revokeSession: async ({ sessionToken }) => {
      await authRequest<void>({
        method: 'POST',
        path: '/logout',
        sessionToken,
      });
    },

    listIdentities: async ({ sessionToken }) => {
      const raw = await authRequest<AuthListIdentitiesResponse>({
        method: 'GET',
        path: '/identities',
        sessionToken,
      });

      return {
        identities: (raw.identities ?? []).map((i) => ({
          provider: i.provider ?? '',
          providerUid: i.providerUid ?? '',
          connectedAtUnix: i.connectedAtUnix ?? 0,
        })),
      };
    },

    unlinkIdentity: async ({ sessionToken, provider }) => {
      await authRequest<void>({
        method: 'DELETE',
        path: `/identities/${encodeURIComponent(provider)}`,
        sessionToken,
      });
    },

    beginTOTPEnrollment: async ({ sessionToken }) => {
      const raw = await authRequest<AuthBeginTOTPEnrollmentResponse>({
        method: 'POST',
        path: '/totp/enroll/begin',
        sessionToken,
      });

      return {
        factorId: raw.factorId ?? '',
        secret: raw.secret ?? '',
        otpauthUrl: raw.otpauthUrl ?? '',
      };
    },

    confirmTOTPEnrollment: async ({ sessionToken, factorId, code }) => {
      const raw = await authRequest<AuthRecoveryCodesResponse>({
        method: 'POST',
        path: '/totp/enroll/confirm',
        sessionToken,
        body: { factorId, code },
      });

      return { recoveryCodes: raw.recoveryCodes ?? [] };
    },

    listMfaFactors: async ({ sessionToken }) => {
      const raw = await authRequest<AuthListMfaFactorsResponse>({
        method: 'GET',
        path: '/mfa/factors',
        sessionToken,
      });

      return {
        factors: (raw.factors ?? []).map((f) => ({
          factorId: f.factorId ?? '',
          type: f.type ?? '',
          label: f.label ?? '',
          verified: f.verified ?? false,
          createdAtUnix: f.createdAtUnix ?? 0,
        })),
      };
    },

    revokeMfaFactor: async ({ sessionToken, factorId }) => {
      await authRequest<void>({
        method: 'DELETE',
        path: `/mfa/factors/${encodeURIComponent(factorId)}`,
        sessionToken,
      });
    },

    regenerateRecoveryCodes: async ({ sessionToken }) => {
      const raw = await authRequest<AuthRecoveryCodesResponse>({
        method: 'POST',
        path: '/mfa/recovery-codes',
        sessionToken,
      });

      return { recoveryCodes: raw.recoveryCodes ?? [] };
    },

    beginPasskeyRegistration: async ({ sessionToken, label }) =>
      toCeremonyResult(
        await authRequest<AuthPasskeyCeremonyResponse>({
          method: 'POST',
          path: '/passkeys/register/begin',
          sessionToken,
          body: { label },
        })
      ),

    finishPasskeyRegistration: async ({
      sessionToken,
      ceremonyId,
      attestationJson,
    }) => {
      const raw = await authRequest<AuthFinishPasskeyRegistrationResponse>({
        method: 'POST',
        path: '/passkeys/register/finish',
        sessionToken,
        body: {
          ceremonyId,
          attestationJson: decodeCeremonyJson(attestationJson),
        },
      });

      return {
        credentialId: raw.credentialId ?? '',
        recoveryCodes: raw.recoveryCodes,
      };
    },

    beginPasskeyLogin: async ({ email }) =>
      toCeremonyResult(
        await authRequest<AuthPasskeyCeremonyResponse>({
          method: 'POST',
          path: '/passkeys/login/begin',
          body: { email },
        })
      ),

    finishPasskeyLogin: async ({ ceremonyId, assertionJson }) =>
      toSessionResult(
        await authRequest<AuthSessionResponse>({
          method: 'POST',
          path: '/passkeys/login/finish',
          body: {
            ceremonyId,
            assertionJson: decodeCeremonyJson(assertionJson),
          },
        })
      ),

    listPasskeys: async ({ sessionToken }) => {
      const raw = await authRequest<AuthListPasskeysResponse>({
        method: 'GET',
        path: '/passkeys',
        sessionToken,
      });

      return {
        passkeys: (raw.passkeys ?? []).map((p) => ({
          passkeyId: p.passkeyId ?? '',
          label: p.label ?? '',
          createdAtUnix: p.createdAtUnix ?? 0,
          lastUsedAtUnix: p.lastUsedAtUnix ?? 0,
        })),
      };
    },

    renamePasskey: async ({ sessionToken, passkeyId, label }) => {
      await authRequest<void>({
        method: 'PATCH',
        path: `/passkeys/${encodeURIComponent(passkeyId)}`,
        sessionToken,
        body: { label },
      });
    },

    deletePasskey: async ({ sessionToken, passkeyId }) => {
      await authRequest<void>({
        method: 'DELETE',
        path: `/passkeys/${encodeURIComponent(passkeyId)}`,
        sessionToken,
      });
    },
  };

  return cached;
};
