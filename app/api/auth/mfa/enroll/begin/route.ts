import { Code, ConnectError } from '@connectrpc/connect';
import { NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  getSessionToken,
  notSignedInResponse,
  sessionExpiredResponse,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

export const POST = async () => {
  const sessionToken = await getSessionToken();
  if (!sessionToken) {
    return notSignedInResponse();
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['beginTOTPEnrollment']>
  >;
  try {
    resp = await getPactAuthClient().beginTOTPEnrollment({ sessionToken });
  } catch (err) {
    if (err instanceof ConnectError) {
      switch (err.code) {
        case Code.Unauthenticated:
          return sessionExpiredResponse();
        case Code.ResourceExhausted:
          return NextResponse.json(
            {
              error: 'too many attempts, try again later',
              code: 'rate_limited',
            },
            { status: 429 }
          );
        case Code.FailedPrecondition:
          return NextResponse.json(
            { error: 'already enrolled', code: 'already_enrolled' },
            { status: 409 }
          );
        default:
          break;
      }
    }

    return NextResponse.json(
      { error: 'could not start TOTP enrollment' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    factorId: resp.factorId,
    secret: resp.secret,
    otpauthUrl: resp.otpauthUrl,
  });
};
