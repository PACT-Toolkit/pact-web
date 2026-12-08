import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  MFA_TOKEN_COOKIE,
  OAUTH_RETURN_TO_COOKIE,
  setSessionCookies,
} from '@/src/framework/auth/pact_auth/cookies';
import {
  AUTH_ERROR_CODES,
  MFA_STEP_UP_ERROR_CODES,
  mapPactAuthError,
} from '@/src/framework/auth/pact_auth/errors';
import {
  MOCK_MFA_CHALLENGE_TOKEN,
  mockSessionCookie,
} from '@/src/framework/auth/pact_auth/mock';
import {
  challengeExpiredResponse,
  getMfaToken,
  invalidJsonResponse,
  isChallengeGoneMessage,
  isString,
  noMfaChallengeResponse,
  readJsonBody,
} from '@/src/framework/auth/pact_auth/route_helpers';
import { isMock, MOCK_USER_ID } from '@/src/framework/helpers/environment';

export const runtime = 'nodejs';

type Body = { code?: unknown; isRecovery?: unknown };

export const POST = async (req: NextRequest) => {
  const mfaToken = await getMfaToken();
  if (!mfaToken) {
    return noMfaChallengeResponse();
  }

  const body = await readJsonBody<Body>(req);
  if (body === null) {
    return invalidJsonResponse();
  }
  if (!isString(body.code) || !body.code) {
    return NextResponse.json(
      { error: 'code is required', code: MFA_STEP_UP_ERROR_CODES.invalidCode },
      { status: 400 }
    );
  }
  const isRecovery = body.isRecovery === true;

  const normalized = body.code.replace(/\s+/g, '').trim();
  if (!isRecovery && !/^\d{6}$/.test(normalized)) {
    return NextResponse.json(
      {
        error: 'Authenticator code must be 6 digits.',
        code: MFA_STEP_UP_ERROR_CODES.invalidCode,
      },
      { status: 400 }
    );
  }
  if (isRecovery && normalized.length < 6) {
    return NextResponse.json(
      {
        error: 'Recovery code looks too short.',
        code: MFA_STEP_UP_ERROR_CODES.invalidCode,
      },
      { status: 400 }
    );
  }

  if (isMock() && mfaToken === MOCK_MFA_CHALLENGE_TOKEN) {
    const res = NextResponse.json({ ok: true, userId: MOCK_USER_ID });
    res.cookies.set(mockSessionCookie());
    res.cookies.delete(MFA_TOKEN_COOKIE);
    res.cookies.delete(OAUTH_RETURN_TO_COOKIE);

    return res;
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['verifyMfa']>
  >;
  try {
    resp = await getPactAuthClient().verifyMfa({
      mfaToken,
      code: normalized,
      isRecovery,
    });
  } catch (err) {
    return verifyErrorResponse(err);
  }

  const res = NextResponse.json({ ok: true, userId: resp.userId });
  setSessionCookies(res, resp);
  res.cookies.delete(MFA_TOKEN_COOKIE);
  res.cookies.delete(OAUTH_RETURN_TO_COOKIE);

  return res;
};

const verifyErrorResponse = (err: unknown): NextResponse => {
  if (err instanceof ConnectError) {
    switch (err.code) {
      case Code.Unauthenticated: {
        if (isChallengeGoneMessage(err.rawMessage)) {
          return challengeExpiredResponse();
        }

        return NextResponse.json(
          {
            error: 'That code didn’t match. Try again.',
            code: MFA_STEP_UP_ERROR_CODES.invalidCode,
          },
          { status: 401 }
        );
      }
      case Code.InvalidArgument:
        return NextResponse.json(
          {
            error: err.rawMessage || 'That code didn’t look right.',
            code: MFA_STEP_UP_ERROR_CODES.invalidCode,
          },
          { status: 400 }
        );
      case Code.ResourceExhausted:
        return NextResponse.json(
          {
            error: 'Too many attempts. Please wait a moment and try again.',
            code: AUTH_ERROR_CODES.rateLimited,
          },
          { status: 429 }
        );
      case Code.FailedPrecondition: {
        const res = NextResponse.json(
          {
            error:
              'We can’t verify a two-factor code for this account right now. Sign in with your passkey instead, then check your authenticator app under Sign-in methods.',
            code: MFA_STEP_UP_ERROR_CODES.mfaUnavailable,
          },
          { status: 400 }
        );
        res.cookies.delete(MFA_TOKEN_COOKIE);

        return res;
      }
      default:
        break;
    }
  }

  const { status, body } = mapPactAuthError(err);

  return NextResponse.json(body, { status });
};
