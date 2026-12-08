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
  MOCK_MFA_LOGIN_EMAIL,
  mockMfaRequiredResponse,
} from '@/src/framework/auth/pact_auth/mock';
import {
  invalidJsonResponse,
  isString,
  readJsonBody,
} from '@/src/framework/auth/pact_auth/route_helpers';
import { isMock } from '@/src/framework/helpers/environment';

export const runtime = 'nodejs';

type LoginBody = { email?: unknown; password?: unknown };

export const POST = async (req: NextRequest) => {
  const body = await readJsonBody<LoginBody>(req);
  if (body === null) {
    return invalidJsonResponse();
  }

  const { email, password } = body;
  if (!isString(email) || !isString(password) || !email || !password) {
    return NextResponse.json(
      { error: 'email and password required' },
      { status: 400 }
    );
  }

  if (isMock() && email === MOCK_MFA_LOGIN_EMAIL) {
    return mockMfaRequiredResponse();
  }

  let resp: Awaited<ReturnType<ReturnType<typeof getPactAuthClient>['login']>>;
  try {
    resp = await getPactAuthClient().login({ email, password });
  } catch (err) {
    return loginErrorResponse(err);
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

const loginErrorResponse = (err: unknown): NextResponse => {
  if (err instanceof ConnectError) {
    if (err.code === Code.Unauthenticated) {
      return NextResponse.json(
        {
          code: AUTH_ERROR_CODES.unauthorized,
          error: 'Invalid email or password.',
        },
        { status: 401 }
      );
    }
    if (err.code === Code.FailedPrecondition) {
      return NextResponse.json(
        {
          code: 'email_not_verified',
          error:
            'Please verify your email before signing in. Check your inbox for the verification link.',
        },
        { status: 403 }
      );
    }
  }
  const { status, body } = mapPactAuthError(err);

  return NextResponse.json(body, { status });
};
