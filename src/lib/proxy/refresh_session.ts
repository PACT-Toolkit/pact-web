import { getGatewayBaseUrl } from '@/src/lib/proxy/gateway_url';

export type RedeemedSession = {
  sessionToken: string;
  refreshToken: string;
  expiresAtUnix: number;
};

const inFlightRenewal = new Map<string, Promise<RedeemedSession | null>>();

export const redeemRefreshToken = async (
  refreshToken: string,
  clientIp?: string
): Promise<RedeemedSession | null> => {
  const existing = inFlightRenewal.get(refreshToken);
  if (existing) return existing;

  const promise = redeemOnce(refreshToken, clientIp).finally(() => {
    inFlightRenewal.delete(refreshToken);
  });
  inFlightRenewal.set(refreshToken, promise);

  return promise;
};

const redeemOnce = async (
  refreshToken: string,
  clientIp?: string
): Promise<RedeemedSession | null> => {
  const headers = new Headers({ 'x-pact-refresh-token': refreshToken });
  if (clientIp) headers.set('x-forwarded-for', clientIp);

  let res: Response;
  try {
    res = await fetch(`${getGatewayBaseUrl()}/v1/auth/session/refresh`, {
      method: 'POST',
      headers,
    });
  } catch {
    return null;
  }

  if (!res.ok) return null;

  let body: {
    sessionToken?: string;
    refreshToken?: string;
    expiresAtUnix?: number;
  };
  try {
    body = await res.json();
  } catch {
    return null;
  }

  if (!body.sessionToken || !body.refreshToken || !body.expiresAtUnix) {
    return null;
  }

  return {
    sessionToken: body.sessionToken,
    refreshToken: body.refreshToken,
    expiresAtUnix: body.expiresAtUnix,
  };
};
