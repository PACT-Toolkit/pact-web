import { Code, ConnectError } from '@connectrpc/connect';
import { NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import { mapPactAuthError } from '@/src/framework/auth/pact_auth/errors';
import {
  challengeExpiredResponse,
  getMfaToken,
  noMfaChallengeResponse,
  parseCeremonyOptions,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

export const POST = async () => {
  const mfaToken = await getMfaToken();
  if (!mfaToken) {
    return noMfaChallengeResponse();
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['beginMfaPasskey']>
  >;
  try {
    resp = await getPactAuthClient().beginMfaPasskey({ mfaToken });
  } catch (err) {
    if (err instanceof ConnectError && err.code === Code.Unauthenticated) {
      return challengeExpiredResponse();
    }

    const { status, body } = mapPactAuthError(err);

    return NextResponse.json(body, { status });
  }

  const parsedOptions = parseCeremonyOptions(resp.optionsJson);
  if (!parsedOptions.ok) {
    return NextResponse.json(
      { error: 'invalid passkey options' },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ceremonyId: resp.ceremonyId,
    options: parsedOptions.options,
  });
};
