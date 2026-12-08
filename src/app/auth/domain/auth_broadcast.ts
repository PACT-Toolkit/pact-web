const CHANNEL = 'pact-auth';
const STORAGE_KEY = 'pact:auth-event';

export const AUTH_EVENT_VERIFIED = 'verified';
export const AUTH_EVENT_PASSWORD_RESET_COMPLETED = 'password_reset_completed';

type AuthEventKind =
  typeof AUTH_EVENT_VERIFIED | typeof AUTH_EVENT_PASSWORD_RESET_COMPLETED;

type AuthEvent = { kind: AuthEventKind; ts: number };

const supportsBroadcastChannel = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.BroadcastChannel === 'function';

const notifyKind = (kind: AuthEventKind): void => {
  if (typeof window === 'undefined') return;

  const payload: AuthEvent = { kind, ts: Date.now() };

  if (supportsBroadcastChannel()) {
    const ch = new BroadcastChannel(CHANNEL);
    try {
      ch.postMessage(payload);
    } finally {
      ch.close();
    }

    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {}
};

const subscribeToKind = (
  kind: AuthEventKind,
  handler: () => void
): (() => void) => {
  if (typeof window === 'undefined') return () => {};

  if (supportsBroadcastChannel()) {
    const ch = new BroadcastChannel(CHANNEL);
    const onMessage = (e: MessageEvent<AuthEvent>) => {
      if (e.data?.kind === kind) handler();
    };
    ch.addEventListener('message', onMessage);

    return () => {
      ch.removeEventListener('message', onMessage);
      ch.close();
    };
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const data = JSON.parse(e.newValue) as AuthEvent;
      if (data?.kind === kind) handler();
    } catch {}
  };
  window.addEventListener('storage', onStorage);

  return () => window.removeEventListener('storage', onStorage);
};

export const notifyVerified = (): void => notifyKind(AUTH_EVENT_VERIFIED);
export const subscribeToVerified = (handler: () => void): (() => void) =>
  subscribeToKind(AUTH_EVENT_VERIFIED, handler);

export const notifyPasswordResetCompleted = (): void =>
  notifyKind(AUTH_EVENT_PASSWORD_RESET_COMPLETED);
export const subscribeToPasswordResetCompleted = (
  handler: () => void
): (() => void) =>
  subscribeToKind(AUTH_EVENT_PASSWORD_RESET_COMPLETED, handler);
