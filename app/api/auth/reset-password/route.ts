import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  MFA_TOKEN_COOKIE,
  MFA_TOKEN_TTL_SECONDS,
  setSessionCookies,
  shortLivedCookieOptions,
} from '@/src/framework/auth/pact_auth/cookies';
import {
  AUTH_ERROR_CODES,
  mapPactAuthError,
} from '@/src/framework/auth/pact_auth/errors';
import {
  MOCK_MFA_RESET_TOKEN,
  mockMfaRequiredResponse,
} from '@/src/framework/auth/pact_auth/mock';
import {
  invalidJsonResponse,
  isString,
  readJsonBody,
} from '@/src/framework/auth/pact_auth/route_helpers';
import { isMock } from '@/src/framework/helpers/environment';

export const runtime = 'nodejs';

type Body = { token?: unknown; password?: unknown };

export const POST = async (req: NextRequest) => {
  const body = await readJsonBody<Body>(req);
  if (body === null) {
    return invalidJsonResponse();
  }

  const { token, password } = body;
  if (!isString(token) || !isString(password) || !token || !password) {
    return NextResponse.json(
      { error: 'token and password required' },
      { status: 400 }
    );
  }

  if (isMock() && token === MOCK_MFA_RESET_TOKEN) {
    return mockMfaRequiredResponse();
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['confirmPasswordReset']>
  >;
  try {
    resp = await getPactAuthClient().confirmPasswordReset({
      token,
      newPassword: password,
    });
  } catch (err) {
    if (err instanceof ConnectError && err.code === Code.Unauthenticated) {
      return NextResponse.json(
        {
          code: AUTH_ERROR_CODES.unauthorized,
          error:
            'This reset link is invalid or has expired. Request a new one to continue.',
        },
        { status: 401 }
      );
    }
    const { status, body } = mapPactAuthError(err);

    return NextResponse.json(body, { status });
  }

  if (resp.mfaRequired) {
    if (!resp.mfaToken) {
      return NextResponse.json(
        { error: 'sign-in service returned an unusable response' },
        { status: 502 }
      );
    }
    const res = NextResponse.json({
      ok: true,
      mfaRequired: true,
      userId: resp.userId,
    });
    res.cookies.set({
      name: MFA_TOKEN_COOKIE,
      value: resp.mfaToken,
      ...shortLivedCookieOptions(MFA_TOKEN_TTL_SECONDS),
    });

    return res;
  }

  const res = NextResponse.json({ ok: true, userId: resp.userId });
  setSessionCookies(res, resp);

  return res;
};
