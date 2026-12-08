import { Code, ConnectError } from '@connectrpc/connect';
import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  MFA_TOKEN_COOKIE,
  MFA_TOKEN_TTL_SECONDS,
  OAUTH_RETURN_TO_COOKIE,
  OAUTH_STATE_COOKIE,
  setSessionCookies,
  shortLivedCookieOptions,
} from '@/src/framework/auth/pact_auth/cookies';
import { mockSessionCookie } from '@/src/framework/auth/pact_auth/mock';
import { rebaseReturnTo } from '@/src/framework/auth/pact_auth/return_to';
import { isMock } from '@/src/framework/helpers/environment';

export const runtime = 'nodejs';

const FALLBACK_RETURN_TO = '/dashboard';

const ALLOWED_PROVIDERS = new Set(['github', 'google', 'meta']);

export const GET = async (
  req: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) => {
  const { provider } = await params;
  if (!ALLOWED_PROVIDERS.has(provider)) {
    return failed(req, 'unknown_provider');
  }

  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const providerError = req.nextUrl.searchParams.get('error');

  if (providerError) {
    return failed(req, providerError);
  }
  if (!code || !state) {
    return failed(req, 'missing_code_or_state');
  }

  const signedState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!signedState) {
    return failed(req, 'missing_state_cookie');
  }

  if (isMock()) {
    const returnTo =
      req.nextUrl.searchParams.get('return_to') || FALLBACK_RETURN_TO;
    const target = rebaseReturnTo(req, returnTo);
    const res = NextResponse.redirect(target);
    res.cookies.set(mockSessionCookie());
    res.cookies.set({
      name: OAUTH_STATE_COOKIE,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: 0,
    });

    return res;
  }

  let resp: Awaited<
    ReturnType<ReturnType<typeof getPactAuthClient>['handleCallback']>
  >;
  try {
    resp = await getPactAuthClient().handleCallback({
      provider,
      code,
      state,
      signedState,
    });
  } catch (err) {
    if (err instanceof ConnectError) {
      switch (err.code) {
        case Code.Unauthenticated:
          return failed(req, 'state_or_code_invalid');
        case Code.AlreadyExists:
          return failed(req, 'email_already_linked');
        case Code.DeadlineExceeded:
        case Code.Unavailable:
          return failed(req, 'provider_timeout');
        default:
          return failed(req, 'callback_failed');
      }
    }

    return failed(req, 'callback_failed');
  }

  const returnTo = resp.returnTo || FALLBACK_RETURN_TO;
  const target = rebaseReturnTo(req, returnTo);

  if (resp.mfaRequired) {
    if (!resp.mfaToken) {
      return failed(req, 'mfa_token_missing');
    }

    const res = NextResponse.redirect(new URL('/login/mfa', req.url));
    res.cookies.set({
      name: MFA_TOKEN_COOKIE,
      value: resp.mfaToken,
      ...shortLivedCookieOptions(MFA_TOKEN_TTL_SECONDS),
    });
    res.cookies.set({
      name: OAUTH_RETURN_TO_COOKIE,
      value: target.toString(),
      ...shortLivedCookieOptions(MFA_TOKEN_TTL_SECONDS),
    });
    burnStateCookie(res);

    return res;
  }

  const res = NextResponse.redirect(target);
  setSessionCookies(res, resp);
  burnStateCookie(res);

  return res;
};

const failed = (req: NextRequest, reason: string) => {
  const url = new URL('/login', req.url);
  url.searchParams.set('oauth_error', reason);
  const res = NextResponse.redirect(url);
  burnStateCookie(res);

  return res;
};

const burnStateCookie = (res: NextResponse) => {
  res.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
};
