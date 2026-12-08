import { type NextRequest, NextResponse } from 'next/server';

import {
  clearSessionCookies,
  setSessionCookies,
} from '@/src/framework/auth/pact_auth/cookies';
import { isMock } from '@/src/framework/helpers/environment';
import { appendForwardedFor, inboundClientIp } from '@/src/lib/proxy/client_ip';
import { redeemRefreshToken } from '@/src/lib/proxy/refresh_session';
import { REFRESH_TOKEN_COOKIE, SESSION_COOKIE } from '@/src/lib/session_cookie';

const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
  '/v1/auth/callback',
];

export const proxy = async (request: NextRequest) => {
  if (isMock()) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));
  const sessionToken = request.cookies.get(SESSION_COOKIE)?.value;

  if (sessionToken || isPublic) {
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (refreshToken) {
    const clientIp = appendForwardedFor(
      request.headers.get('x-forwarded-for'),
      inboundClientIp(request.headers)
    );
    const renewed = await redeemRefreshToken(refreshToken, clientIp);
    if (renewed) {
      request.cookies.set(SESSION_COOKIE, renewed.sessionToken);
      const response = NextResponse.next({ request });
      setSessionCookies(response, renewed);

      return response;
    }
  }

  const redirectResponse = NextResponse.redirect(
    new URL('/login', request.url)
  );
  clearSessionCookies(redirectResponse);

  return redirectResponse;
};

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico|api/).*)'],
};
