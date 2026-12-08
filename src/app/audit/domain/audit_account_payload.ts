import { type PactAccount } from '@/src/__codegen__/schema/pact-account';

export type AccountPayload = Partial<PactAccount>;

export const ACCOUNT_EVENT_LABELS: Record<PactAccount['event_id'], string> = {
  user_erasure_requested: 'Erasure requested (GDPR)',
  consent_recorded: 'Consent recorded',
  profile_updated: 'Profile updated',
  preferences_updated: 'Preferences updated',
};

export const decodeAccountPayload = (raw: string): AccountPayload | null => {
  try {
    const p = JSON.parse(raw) as unknown;
    if (typeof p !== 'object' || p === null || Array.isArray(p)) return null;

    return p as AccountPayload;
  } catch {
    return null;
  }
};
