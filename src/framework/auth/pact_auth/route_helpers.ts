import 'server-only';

import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';

import { MFA_TOKEN_COOKIE, SESSION_COOKIE } from './cookies';
import { MFA_STEP_UP_ERROR_CODES } from './errors';

export const isString = (v: unknown): v is string => typeof v === 'string';

export const readJsonBody = async <T>(req: NextRequest): Promise<T | null> => {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
};

export const invalidJsonResponse = (): NextResponse =>
  NextResponse.json({ error: 'invalid json' }, { status: 400 });

export const getSessionToken = async (): Promise<string | null> =>
  (await cookies()).get(SESSION_COOKIE)?.value ?? null;

export const notSignedInResponse = (): NextResponse =>
  NextResponse.json({ error: 'not signed in' }, { status: 401 });

export const sessionExpiredResponse = (): NextResponse =>
  NextResponse.json({ error: 'session expired' }, { status: 401 });

export const getMfaToken = async (): Promise<string | undefined> =>
  (await cookies()).get(MFA_TOKEN_COOKIE)?.value;

export const noMfaChallengeResponse = (): NextResponse =>
  NextResponse.json(
    {
      error: 'No sign-in in progress. Start again from the login page.',
      code: MFA_STEP_UP_ERROR_CODES.noChallenge,
    },
    { status: 401 }
  );

export const isChallengeGoneMessage = (raw: string): boolean => {
  const lower = raw.toLowerCase();

  return lower.includes('challenge') || lower.includes('expired');
};

export const challengeExpiredResponse = (): NextResponse => {
  const res = NextResponse.json(
    {
      error: 'Your sign-in attempt expired. Enter your password again.',
      code: MFA_STEP_UP_ERROR_CODES.challengeExpired,
    },
    { status: 401 }
  );
  res.cookies.delete(MFA_TOKEN_COOKIE);

  return res;
};

export const parseCeremonyOptions = (
  bytes: Uint8Array
): { ok: true; options: unknown } | { ok: false } => {
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as
      { publicKey?: unknown } | unknown;
    const options =
      parsed && typeof parsed === 'object' && 'publicKey' in parsed
        ? (parsed as { publicKey: unknown }).publicKey
        : parsed;

    return { ok: true, options };
  } catch {
    return { ok: false };
  }
};
