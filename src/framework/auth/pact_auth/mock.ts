import 'server-only';

import { NextResponse } from 'next/server';

import { MOCK_USER_ID } from '@/src/framework/helpers/environment';

import {
  MFA_TOKEN_COOKIE,
  MFA_TOKEN_TTL_SECONDS,
  SESSION_COOKIE,
  shortLivedCookieOptions,
} from './cookies';

export const MOCK_MFA_LOGIN_EMAIL = 'mfa-demo@pact.dev';

export const MOCK_MFA_RESET_TOKEN = 'mock-mfa-reset-token';

export const MOCK_MFA_CHALLENGE_TOKEN = 'mock-mfa-challenge-token';

export const mockMfaRequiredResponse = (): NextResponse => {
  const res = NextResponse.json({
    ok: true,
    mfaRequired: true,
    userId: MOCK_USER_ID,
  });
  res.cookies.set({
    name: MFA_TOKEN_COOKIE,
    value: MOCK_MFA_CHALLENGE_TOKEN,
    ...shortLivedCookieOptions(MFA_TOKEN_TTL_SECONDS),
  });

  return res;
};

export const MOCK_SESSION_TOKEN = 'mock-session-token';

export const mockSessionCookie = () => ({
  name: SESSION_COOKIE,
  value: MOCK_SESSION_TOKEN,
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: false,
  path: '/',
  maxAge: 60 * 60 * 24 * 365,
});
