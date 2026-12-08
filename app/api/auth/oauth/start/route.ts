import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { isOAuthProviderEnabled } from '@/src/app/auth/domain/enabled_oauth_providers';
import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import { OAUTH_STATE_COOKIE } from '@/src/framework/auth/pact_auth/cookies';
import { defaultReturnTo } from '@/src/framework/auth/pact_auth/return_to';
import { isMock } from '@/src/framework/helpers/environment';

export const runtime = 'nodejs';

const STATE_TTL_SECONDS = 600;

const ALLOWED_PROVIDERS = new Set(['github', 'google', 'meta']);

export const GET = async (req: NextRequest) => {
  const provider = req.nextUrl.searchParams.get('provider');
  if (!provider || !ALLOWED_PROVIDERS.has(provider)) {
    return NextResponse.json({ error: 'unknown provider' }, { status: 400 });
  }

  if (!isOAuthProviderEnabled(provider)) {
    const url = new URL('/login', req.url);
    url.searchParams.set('oauth_error', 'unknown_provider');

    return NextResponse.redirect(url);
  }

  const returnToParam = req.nextUrl.searchParams.get('return_to');
  const returnTo = returnToParam ?? defaultReturnTo(req);

  if (isMock()) {
    const cb = new URL(`/v1/auth/callback/${provider}`, req.nextUrl.origin);
    cb.searchParams.set('code', 'mock-code');
    cb.searchParams.set('state', 'mock-state');
    cb.searchParams.set('return_to', returnTo);
    const res = NextResponse.redirect(cb);
    res.cookies.set({
      name: OAUTH_STATE_COOKIE,
      value: 'mock-state-envelope',
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: STATE_TTL_SECONDS,
    });

    return res;
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['startLogin']>
  >;
  try {
    resp = await getPactAuthClient().startLogin({ provider, returnTo });
  } catch (err) {
    if (err instanceof ConnectError && err.code === Code.InvalidArgument) {
      return NextResponse.json({ error: err.rawMessage }, { status: 400 });
    }

    return NextResponse.json({ error: 'oauth start failed' }, { status: 500 });
  }

  const res = NextResponse.redirect(resp.authorizationUrl);
  res.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: resp.state,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: STATE_TTL_SECONDS,
  });

  return res;
};
