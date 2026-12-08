import { type NextRequest, NextResponse } from 'next/server';

import { getPactAuthClient } from '@/src/framework/auth/pact_auth/client';
import {
  clearSessionCookies,
  SESSION_COOKIE,
} from '@/src/framework/auth/pact_auth/cookies';

export const runtime = 'nodejs';

export const POST = async (req: NextRequest) => {
  const token = req.cookies.get(SESSION_COOKIE)?.value;

  if (token) {
    try {
      await getPactAuthClient().revokeSession({ sessionToken: token });
    } catch {}
  }

  const res = NextResponse.json({ ok: true });
  clearSessionCookies(res);

  return res;
};
