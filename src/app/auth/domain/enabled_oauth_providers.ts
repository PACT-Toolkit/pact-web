import 'server-only';

import {
  OAUTH_PROVIDERS,
  type OAuthProvider,
} from '@/src/app/auth/domain/oauth_providers';

export const parseEnabledOAuthProviders = (
  raw: string | undefined
): OAuthProvider[] => {
  const value = raw?.trim().toLowerCase() ?? '';
  if (value === '') return OAUTH_PROVIDERS;
  if (value === 'none') return [];

  const wanted = new Set(value.split(',').map((id) => id.trim()));

  return OAUTH_PROVIDERS.filter((p) => wanted.has(p.id));
};

export const getEnabledOAuthProviders = (): OAuthProvider[] =>
  parseEnabledOAuthProviders(process.env.PACT_AUTH_OAUTH_PROVIDERS);

export const isOAuthProviderEnabled = (id: string): boolean =>
  getEnabledOAuthProviders().some((p) => p.id === id);
