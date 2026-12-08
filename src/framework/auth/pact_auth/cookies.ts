import 'server-only';

import { type NextResponse } from 'next/server';

import { authCookieBaseOptions } from '@/src/lib/cookie_options';
import {
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
  SESSION_COOKIE,
} from '@/src/lib/session_cookie';

import { type AuthSessionResult } from './client';

export {
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
  SESSION_COOKIE,
};

export const MFA_TOKEN_COOKIE = 'pact_mfa_token';

export const OAUTH_STATE_COOKIE = 'pact_oauth_state';

export const OAUTH_RETURN_TO_COOKIE = 'pact_oauth_return_to';

export const MFA_TOKEN_TTL_SECONDS = 5 * 60;

export const shortLivedCookieOptions = (maxAge: number) => ({
  ...authCookieBaseOptions(),
  maxAge,
});

export const sessionCookieOptions = (expires: Date) => ({
  ...authCookieBaseOptions(),
  expires,
});

export const refreshTokenCookieOptions = () => ({
  ...authCookieBaseOptions(),
  maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
});

export const setSessionCookies = (
  res: NextResponse,
  session: Pick<
    AuthSessionResult,
    'sessionToken' | 'refreshToken' | 'expiresAtUnix'
  >
): void => {
  res.cookies.set({
    name: SESSION_COOKIE,
    value: session.sessionToken,
    ...sessionCookieOptions(new Date(session.expiresAtUnix * 1000)),
  });
  if (session.refreshToken) {
    res.cookies.set({
      name: REFRESH_TOKEN_COOKIE,
      value: session.refreshToken,
      ...refreshTokenCookieOptions(),
    });
  }
};

export const clearSessionCookies = (res: NextResponse): void => {
  res.cookies.set({
    name: SESSION_COOKIE,
    value: '',
    ...authCookieBaseOptions(),
    maxAge: 0,
  });
  res.cookies.set({
    name: REFRESH_TOKEN_COOKIE,
    value: '',
    ...authCookieBaseOptions(),
    maxAge: 0,
  });
};
