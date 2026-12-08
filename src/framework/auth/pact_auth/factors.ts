import 'server-only';

import { cookies } from 'next/headers';

import { isMock } from '@/src/framework/helpers/environment';

import { getPactAuthClient } from './client';
import { SESSION_COOKIE } from './cookies';
import { MOCK_SESSION_TOKEN } from './mock';

const currentSessionToken = async (): Promise<string | undefined> => {
  if (isMock()) return MOCK_SESSION_TOKEN;

  return (await cookies()).get(SESSION_COOKIE)?.value;
};

export type MfaFactorView = {
  factorId: string;
  type: string;
  label: string;
  verified: boolean;
  createdAt: Date;
};

export const listMfaFactors = async (): Promise<MfaFactorView[]> => {
  const sessionToken = await currentSessionToken();
  if (!sessionToken) return [];

  try {
    const resp = await getPactAuthClient().listMfaFactors({ sessionToken });

    return resp.factors
      .filter((f) => f.type.toLowerCase() === 'totp')
      .map((f) => ({
        factorId: f.factorId,
        type: f.type,
        label: f.label,
        verified: f.verified,
        createdAt: new Date(Number(f.createdAtUnix) * 1000),
      }));
  } catch {
    return [];
  }
};

export type PasskeyView = {
  passkeyId: string;
  label: string;
  createdAt: Date;
  lastUsedAt: Date | null;
};

export const listPasskeys = async (): Promise<PasskeyView[]> => {
  const sessionToken = await currentSessionToken();
  if (!sessionToken) return [];

  try {
    const resp = await getPactAuthClient().listPasskeys({ sessionToken });

    return resp.passkeys.map((p) => ({
      passkeyId: p.passkeyId,
      label: p.label,
      createdAt: new Date(Number(p.createdAtUnix) * 1000),
      lastUsedAt:
        Number(p.lastUsedAtUnix) > 0
          ? new Date(Number(p.lastUsedAtUnix) * 1000)
          : null,
    }));
  } catch {
    return [];
  }
};

export const hasWebAuthnFactor = async (): Promise<boolean> => {
  const passkeys = await listPasskeys();
  if (passkeys.length > 0) return true;

  const sessionToken = await currentSessionToken();
  if (!sessionToken) return false;
  try {
    const resp = await getPactAuthClient().listMfaFactors({ sessionToken });

    return resp.factors.some(
      (f) =>
        f.verified &&
        (f.type.toLowerCase() === 'webauthn' ||
          f.type.toLowerCase() === 'passkey')
    );
  } catch {
    return false;
  }
};

export type OAuthIdentityView = {
  provider: string;
  providerUid: string;
  connectedAt: Date;
};

export const listIdentities = async (): Promise<OAuthIdentityView[]> => {
  const sessionToken = await currentSessionToken();
  if (!sessionToken) return [];

  try {
    const resp = await getPactAuthClient().listIdentities({ sessionToken });

    return resp.identities.map((i) => ({
      provider: i.provider,
      providerUid: i.providerUid,
      connectedAt: new Date(Number(i.connectedAtUnix) * 1000),
    }));
  } catch {
    return [];
  }
};
