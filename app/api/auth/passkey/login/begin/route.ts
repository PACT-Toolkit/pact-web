import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  invalidJsonResponse,
  isString,
  parseCeremonyOptions,
  readJsonBody,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

type Body = { email?: unknown };

export const POST = async (req: NextRequest) => {
  const body = await readJsonBody<Body>(req);
  if (body === null) {
    return invalidJsonResponse();
  }

  const email = isString(body.email) ? body.email : '';

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['beginPasskeyLogin']>
  >;
  try {
    resp = await getPactAuthClient().beginPasskeyLogin({ email });
  } catch (err) {
    if (err instanceof ConnectError && err.code === Code.ResourceExhausted) {
      return NextResponse.json(
        { error: 'too many attempts, try again later' },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: 'could not start passkey sign-in' },
      { status: 500 }
    );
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
