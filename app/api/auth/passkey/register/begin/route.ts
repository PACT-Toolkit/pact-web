import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  getSessionToken,
  invalidJsonResponse,
  isString,
  notSignedInResponse,
  parseCeremonyOptions,
  readJsonBody,
  sessionExpiredResponse,
} from '@/src/framework/auth/pact_auth/route_helpers';

export const runtime = 'nodejs';

type Body = { label?: unknown };

export const POST = async (req: NextRequest) => {
  const sessionToken = await getSessionToken();
  if (!sessionToken) {
    return notSignedInResponse();
  }

  const body = await readJsonBody<Body>(req);
  if (body === null) {
    return invalidJsonResponse();
  }

  const rawLabel = isString(body.label) ? body.label.trim() : '';
  const label = rawLabel.length > 0 ? rawLabel.slice(0, 64) : 'Passkey';

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['beginPasskeyRegistration']>
  >;
  try {
    resp = await getPactAuthClient().beginPasskeyRegistration({
      sessionToken,
      label,
    });
  } catch (err) {
    if (err instanceof ConnectError) {
      switch (err.code) {
        case Code.Unauthenticated:
          return sessionExpiredResponse();
        case Code.InvalidArgument:
          return NextResponse.json({ error: err.rawMessage }, { status: 400 });
        case Code.ResourceExhausted:
          return NextResponse.json(
            { error: 'too many attempts, try again later' },
            { status: 429 }
          );
        default:
          break;
      }
    }

    return NextResponse.json(
      { error: 'could not start passkey enrollment' },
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
