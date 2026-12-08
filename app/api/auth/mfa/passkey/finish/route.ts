import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  MFA_TOKEN_COOKIE,
  OAUTH_RETURN_TO_COOKIE,
  setSessionCookies,
} from '@/src/framework/auth/pact_auth/cookies';
import {
  MFA_STEP_UP_ERROR_CODES,
  mapPactAuthError,
} from '@/src/framework/auth/pact_auth/errors';
import {
  getMfaToken,
  invalidJsonResponse,
  isChallengeGoneMessage,
  isString,
  noMfaChallengeResponse,
  readJsonBody,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

type Body = { ceremonyId?: unknown; assertion?: unknown };

export const POST = async (req: NextRequest) => {
  const mfaToken = await getMfaToken();
  if (!mfaToken) {
    return noMfaChallengeResponse();
  }

  const body = await readJsonBody<Body>(req);
  if (body === null) {
    return invalidJsonResponse();
  }
  if (!isString(body.ceremonyId) || !body.ceremonyId) {
    return NextResponse.json(
      {
        error: 'ceremonyId is required',
        code: MFA_STEP_UP_ERROR_CODES.invalidCode,
      },
      { status: 400 }
    );
  }
  if (!body.assertion || typeof body.assertion !== 'object') {
    return NextResponse.json(
      {
        error: 'assertion is required',
        code: MFA_STEP_UP_ERROR_CODES.invalidCode,
      },
      { status: 400 }
    );
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['finishMfaPasskey']>
  >;
  try {
    resp = await getPactAuthClient().finishMfaPasskey({
      mfaToken,
      ceremonyId: body.ceremonyId,
      assertionJson: new TextEncoder().encode(JSON.stringify(body.assertion)),
    });
  } catch (err) {
    return finishMfaPasskeyErrorResponse(err);
  }

  const res = NextResponse.json({ ok: true, userId: resp.userId });
  setSessionCookies(res, resp);
  res.cookies.delete(MFA_TOKEN_COOKIE);
  res.cookies.delete(OAUTH_RETURN_TO_COOKIE);

  return res;
};

const finishMfaPasskeyErrorResponse = (err: unknown): NextResponse => {
  if (err instanceof ConnectError && err.code === Code.Unauthenticated) {
    const challengeGone = isChallengeGoneMessage(err.rawMessage);
    const res = NextResponse.json(
      {
        error: challengeGone
          ? 'Your sign-in attempt expired. Enter your password again.'
          : 'Your passkey could not be verified. Enter your password again.',
        code: challengeGone
          ? MFA_STEP_UP_ERROR_CODES.challengeExpired
          : MFA_STEP_UP_ERROR_CODES.passkeyFailed,
      },
      { status: 401 }
    );
    res.cookies.delete(MFA_TOKEN_COOKIE);

    return res;
  }

  const { status, body } = mapPactAuthError(err);

  return NextResponse.json(body, { status });
};
