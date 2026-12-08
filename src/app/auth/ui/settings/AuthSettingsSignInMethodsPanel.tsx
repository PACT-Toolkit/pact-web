'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

import { hasVerifiedTotpFactor } from '@/src/app/auth/domain/auth_settings_factors';
import { type OAuthProvider } from '@/src/app/auth/domain/oauth_providers';

import { AuthSettingsConnectedAccountsCard } from './AuthSettingsConnectedAccountsCard';
import { AuthSettingsPasskeysCard } from './AuthSettingsPasskeysCard';
import { AuthSettingsRecoveryCodesCard } from './AuthSettingsRecoveryCodesCard';
import { AuthSettingsTwoFactorCard } from './AuthSettingsTwoFactorCard';
import {
  type MfaFactor,
  type OAuthIdentitySummary,
  type Passkey,
} from './types';

type Props = {
  factors: MfaFactor[];
  passkeys: Passkey[];
  identities: OAuthIdentitySummary[];
  enabledProviders: OAuthProvider[];
};

export const AuthSettingsSignInMethodsPanel = ({
  factors,
  passkeys,
  identities,
  enabledProviders,
}: Props) => {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const refresh = () => startTransition(() => router.refresh());

  const hasVerifiedTotp = hasVerifiedTotpFactor(factors);
  const hasVerifiedPasskey = passkeys.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <AuthSettingsPasskeysCard passkeys={passkeys} onChanged={refresh} />
      <AuthSettingsConnectedAccountsCard
        identities={identities}
        enabledProviders={enabledProviders}
        onChanged={refresh}
      />
      <AuthSettingsTwoFactorCard factors={factors} onChanged={refresh} />
      <AuthSettingsRecoveryCodesCard
        canGenerate={hasVerifiedTotp || hasVerifiedPasskey}
      />
      {pending && (
        <span className="sr-only" aria-live="polite">
          Refreshing…
        </span>
      )}
    </div>
  );
};
