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
    ReturnType<ReturnType<typeof getPactAuthClient>['regenerateRecoveryCodes']>
  >;
  try {
    resp = await getPactAuthClient().regenerateRecoveryCodes({ sessionToken });
  } catch (err) {
    if (err instanceof ConnectError) {
      switch (err.code) {
        case Code.Unauthenticated:
          return sessionExpiredResponse();
        case Code.FailedPrecondition:
          return NextResponse.json(
            { error: 'enroll a TOTP factor before generating recovery codes' },
            { status: 409 }
          );
        default:
          break;
      }
    }

    return NextResponse.json(
      { error: 'could not regenerate recovery codes' },
      { status: 500 }
    );
  }

  return NextResponse.json({ recoveryCodes: resp.recoveryCodes });
};
