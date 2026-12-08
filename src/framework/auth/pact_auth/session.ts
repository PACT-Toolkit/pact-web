import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { isMock, MOCK_USER_ID } from '@/src/framework/helpers/environment';

import { getPactAuthClient } from './client';
import { SESSION_COOKIE } from './cookies';

const MOCK_SESSION_EXPIRES_AT = new Date(
  Date.now() + 365 * 24 * 60 * 60 * 1000
);

export type Session = {
  userId: string;
  expiresAt: Date;
};

export const requireSession = async (): Promise<Session> => {
  const session = await validateSessionFromCookies();
  if (!session) {
    redirect('/login');
  }

  return session;
};

export const validateSessionFromCookies = async (): Promise<Session | null> => {
  if (isMock()) {
    return { userId: MOCK_USER_ID, expiresAt: MOCK_SESSION_EXPIRES_AT };
  }

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let resp;
  try {
    resp = await getPactAuthClient().validateSession({ sessionToken: token });
  } catch {
    return null;
  }
  if (!resp.valid || !resp.userId) return null;

  return {
    userId: resp.userId,
    expiresAt: new Date(Number(resp.expiresAtUnix) * 1000),
  };
};
