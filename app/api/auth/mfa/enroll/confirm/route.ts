import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  getSessionToken,
  invalidJsonResponse,
  isString,
  notSignedInResponse,
  readJsonBody,
  sessionExpiredResponse,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

type Body = { factorId?: unknown; code?: unknown };

export const POST = async (req: NextRequest) => {
  const sessionToken = await getSessionToken();
  if (!sessionToken) {
    return notSignedInResponse();
  }

  const body = await readJsonBody<Body>(req);
  if (body === null) {
    return invalidJsonResponse();
  }

  if (!isString(body.factorId) || !body.factorId) {
    return NextResponse.json(
      { error: 'factorId is required' },
      { status: 400 }
    );
  }
  if (!isString(body.code) || !/^\d{6}$/.test(body.code)) {
    return NextResponse.json(
      { error: 'code must be 6 digits', code: 'invalid_code' },
      { status: 400 }
    );
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['confirmTOTPEnrollment']>
  >;
  try {
    resp = await getPactAuthClient().confirmTOTPEnrollment({
      sessionToken,
      factorId: body.factorId,
      code: body.code,
    });
  } catch (err) {
    if (err instanceof ConnectError) {
      switch (err.code) {
        case Code.Unauthenticated:
          return sessionExpiredResponse();
        case Code.InvalidArgument:
          return NextResponse.json(
            { error: 'invalid code', code: 'invalid_code' },
            { status: 400 }
          );
        case Code.NotFound:
          return NextResponse.json(
            { error: 'enrollment not found', code: 'not_found' },
            { status: 404 }
          );
        case Code.ResourceExhausted:
          return NextResponse.json(
            {
              error: 'too many attempts, try again later',
              code: 'rate_limited',
            },
            { status: 429 }
          );
        default:
          break;
      }
    }

    return NextResponse.json(
      { error: 'could not confirm enrollment' },
      { status: 500 }
    );
  }

  return NextResponse.json({ recoveryCodes: resp.recoveryCodes });
};
