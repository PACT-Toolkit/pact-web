import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import { setSessionCookies } from '@/src/framework/auth/pact_auth/cookies';
import {
  rebaseReturnTo,
  requestOrigin,
} from '@/src/framework/auth/pact_auth/return_to';

export const runtime = 'nodejs';

const FALLBACK_RETURN_TO = '/dashboard';

export const GET = async (req: NextRequest) => {
  const origin = requestOrigin(req);

  const token = req.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.redirect(
      new URL('/verify-email/failed?reason=missing_token', origin)
    );
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['verifyEmail']>
  >;
  try {
    resp = await getPactAuthClient().verifyEmail({ token });
  } catch (err) {
    const reason =
      err instanceof ConnectError && err.code === Code.Unauthenticated
        ? 'invalid_or_expired'
        : 'server_error';

    return NextResponse.redirect(
      new URL(`/verify-email/failed?reason=${reason}`, origin)
    );
  }

  const rebased = rebaseReturnTo(req, resp.returnTo || FALLBACK_RETURN_TO);
  const nextPath =
    rebased.origin === origin
      ? rebased.pathname + rebased.search
      : FALLBACK_RETURN_TO;

  const success = new URL('/verify-email/success', origin);
  success.searchParams.set('next', nextPath);

  const res = NextResponse.redirect(success);
  setSessionCookies(res, resp);

  return res;
};
