import {
  OAUTH_PROVIDERS,
  type OAuthProvider,
} from '@/src/app/auth/domain/oauth_providers';

export const providerMeta = (
  id: string
): OAuthProvider | { id: string; name: string; iconPath: string } => {
  const known = OAUTH_PROVIDERS.find((p) => p.id === id);
  if (known) return known;

  return {
    id,
    name: id.charAt(0).toUpperCase() + id.slice(1),
    iconPath: '',
  };
};
