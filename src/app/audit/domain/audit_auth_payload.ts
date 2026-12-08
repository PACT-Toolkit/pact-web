import { type PactAuth } from '@/src/__codegen__/schema/pact-auth';

export type AuthPayload = Partial<PactAuth>;

export const AUTH_EVENT_LABELS: Record<PactAuth['event_id'], string> = {
  login_started: 'Login started',
  login_succeeded: 'Login succeeded',
  login_failed: 'Login failed',
  login_unverified: 'Login blocked (unverified)',
  register_succeeded: 'Registered',
  email_verification_requested: 'Verification email sent',
  email_verified: 'Email verified',
  password_set_link_requested: 'Password set link requested',
  password_reset_requested: 'Password reset requested',
  password_changed: 'Password changed',
  session_revoked: 'Session revoked',
  user_sessions_revoked: 'All sessions revoked',
};

export const decodeAuthPayload = (raw: string): AuthPayload | null => {
  try {
    const p = JSON.parse(raw) as unknown;
    if (typeof p !== 'object' || p === null || Array.isArray(p)) return null;

    return p as AuthPayload;
  } catch {
    return null;
  }
};
