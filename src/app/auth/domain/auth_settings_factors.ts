import { type MfaFactor } from '@/src/app/auth/ui/settings/types';

export const hasVerifiedTotpFactor = (factors: MfaFactor[]): boolean =>
  factors.some((f) => f.type.toLowerCase() === 'totp' && f.verified);
