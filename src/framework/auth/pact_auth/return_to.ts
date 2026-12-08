import 'server-only';

import { type NextRequest } from 'next/server';

export const requestOrigin = (req: NextRequest): string => {
  const forwardedHost = req.headers.get('x-forwarded-host');
  const host = forwardedHost ?? req.headers.get('host');
  const forwardedProto = req.headers.get('x-forwarded-proto');
  const proto = forwardedProto ?? req.nextUrl.protocol.replace(/:$/, '');
  if (host) return `${proto}://${host}`;

  return req.nextUrl.origin;
};

export const defaultReturnTo = (
  req: NextRequest,
  path = '/dashboard'
): string => {
  const explicit = process.env.PACT_AUTH_DEFAULT_RETURN_TO;
  if (explicit) return explicit;

  return `${requestOrigin(req)}${path}`;
};

export const rebaseReturnTo = (req: NextRequest, returnTo: string): URL => {
  const allowed =
    process.env.NODE_ENV === 'development' ||
    process.env.PACT_AUTH_REBASE_RETURN_TO === '1';

  if (!allowed) {
    try {
      return new URL(returnTo);
    } catch {
      return new URL(returnTo, requestOrigin(req));
    }
  }

  const origin = requestOrigin(req);
  let pathAndQuery: string;
  try {
    const stored = new URL(returnTo);
    pathAndQuery = stored.pathname + stored.search;
  } catch {
    pathAndQuery = returnTo.startsWith('/') ? returnTo : `/${returnTo}`;
  }

  return new URL(pathAndQuery, origin);
};
