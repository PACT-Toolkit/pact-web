import { type NextRequest, NextResponse } from 'next/server';

import { authCookieBaseOptions } from '@/src/lib/cookie_options';
import { appendForwardedFor, inboundClientIp } from '@/src/lib/proxy/client_ip';
import { getGatewayBaseUrl } from '@/src/lib/proxy/gateway_url';
import {
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
  SESSION_COOKIE,
} from '@/src/lib/session_cookie';

const REFRESH_HEADER = 'x-pact-refresh-token';
const NEW_SESSION_HEADER = 'x-pact-new-session-token';
const NEW_REFRESH_HEADER = 'x-pact-new-refresh-token';
const NEW_EXPIRES_HEADER = 'x-pact-new-expires-at-unix';

export interface ProxyToGatewayOptions {
  upstreamPath: string;
}

type RotatedPair = {
  sessionToken: string;
  refreshToken: string;
  expiresAtUnix: string;
};

const inFlightRefresh = new Map<string, Promise<RotatedPair | null>>();

const toProxyResponse = (upstream: Response): NextResponse => {
  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    if (
      k === 'content-encoding' ||
      k === 'transfer-encoding' ||
      k === 'connection' ||
      k === NEW_SESSION_HEADER ||
      k === NEW_REFRESH_HEADER ||
      k === NEW_EXPIRES_HEADER
    ) {
      return;
    }
    out.set(key, value);
  });

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: out,
  });
};

const readRotatedPair = (upstream: Response): RotatedPair | null => {
  const newSession = upstream.headers.get(NEW_SESSION_HEADER);
  const newExpires = upstream.headers.get(NEW_EXPIRES_HEADER);
  if (!newSession || !newExpires) return null;

  return {
    sessionToken: newSession,
    refreshToken: upstream.headers.get(NEW_REFRESH_HEADER) ?? '',
    expiresAtUnix: newExpires,
  };
};

export async function proxyToGateway(
  req: NextRequest,
  { upstreamPath }: ProxyToGatewayOptions
): Promise<NextResponse> {
  const session = req.cookies.get(SESSION_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const headers = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  if (session) headers.set('authorization', `Bearer ${session}`);

  const leaderPromise = session ? inFlightRefresh.get(session) : undefined;
  const isFollower = Boolean(leaderPromise);
  let resolveLeader: ((pair: RotatedPair | null) => void) | undefined;
  if (refresh && session && !leaderPromise) {
    headers.set(REFRESH_HEADER, refresh);
    const promise = new Promise<RotatedPair | null>((resolve) => {
      resolveLeader = resolve;
    });
    inFlightRefresh.set(session, promise);
  }

  const forwardedFor = appendForwardedFor(
    headers.get('x-forwarded-for'),
    inboundClientIp(req.headers)
  );
  if (forwardedFor) headers.set('x-forwarded-for', forwardedFor);

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';

  const bufferedBody =
    isFollower && hasBody ? await req.arrayBuffer() : undefined;

  const fetchUpstream = (fetchHeaders: Headers) =>
    fetch(`${getGatewayBaseUrl()}${upstreamPath}${req.nextUrl.search}`, {
      method: req.method,
      headers: fetchHeaders,
      ...(hasBody && { body: bufferedBody ?? req.body, duplex: 'half' }),
    } as RequestInit);

  let rotated: RotatedPair | null = null;
  let res: NextResponse;
  let upstreamStatus: number;
  try {
    const upstream = await fetchUpstream(headers);
    upstreamStatus = upstream.status;
    res = toProxyResponse(upstream);
    rotated = readRotatedPair(upstream);
  } finally {
    if (resolveLeader) {
      resolveLeader(rotated);
      if (session) inFlightRefresh.delete(session);
    }
  }

  let leaderRotated: RotatedPair | null = null;
  if (leaderPromise) {
    leaderRotated = await leaderPromise;
    if (leaderRotated) rotated = leaderRotated;
  }

  if (isFollower && upstreamStatus === 401 && leaderRotated) {
    try {
      await res.body?.cancel();
    } catch {}

    const retryHeaders = new Headers(headers);
    retryHeaders.set('authorization', `Bearer ${leaderRotated.sessionToken}`);
    retryHeaders.delete(REFRESH_HEADER);
    const retryUpstream = await fetchUpstream(retryHeaders);
    res = toProxyResponse(retryUpstream);
  }

  if (rotated) {
    res.cookies.set({
      name: SESSION_COOKIE,
      value: rotated.sessionToken,
      ...authCookieBaseOptions(),
      expires: new Date(Number(rotated.expiresAtUnix) * 1000),
    });
    if (rotated.refreshToken) {
      res.cookies.set({
        name: REFRESH_TOKEN_COOKIE,
        value: rotated.refreshToken,
        ...authCookieBaseOptions(),
        maxAge: REFRESH_TOKEN_COOKIE_MAX_AGE_SECONDS,
      });
    }
  }

  return res;
}
