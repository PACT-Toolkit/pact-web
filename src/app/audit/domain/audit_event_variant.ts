import {
  type AccountPayload,
  decodeAccountPayload,
} from '@/src/app/audit/domain/audit_account_payload';
import {
  type AuthPayload,
  decodeAuthPayload,
} from '@/src/app/audit/domain/audit_auth_payload';
import {
  type FilesPayload,
  decodeFilesPayload,
} from '@/src/app/audit/domain/audit_files_payload';
import {
  type DecisionPayload,
  parseDecisionPayload,
} from '@/src/lib/decisions/decision_payload';

export type AuditEventVariant =
  | { kind: 'decisions'; payload: DecisionPayload }
  | { kind: 'auth'; payload: AuthPayload }
  | { kind: 'account'; payload: AccountPayload }
  | { kind: 'files'; payload: FilesPayload }
  | { kind: 'unknown'; raw: string };

export const AUDIT_TOPIC_REGISTRY = {
  'pact.auth': {
    kind: 'auth',
    label: 'pact.auth (sign-in / passkey / MFA)',
    decode: decodeAuthPayload,
  },
  'pact.account': {
    kind: 'account',
    label: 'pact.account (profile / consents / GDPR)',
    decode: decodeAccountPayload,
  },
  'pact.files': {
    kind: 'files',
    label: 'pact.files (upload lifecycle)',
    decode: decodeFilesPayload,
  },
  'pact.decisions': {
    kind: 'decisions',
    label: 'pact.decisions (allow / block / canceled calls)',
    decode: parseDecisionPayload,
  },
} as const;

export type AuditTopic = keyof typeof AUDIT_TOPIC_REGISTRY;

export const AUDIT_TOPIC_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All topics' },
  ...Object.entries(AUDIT_TOPIC_REGISTRY).map(([topic, { label }]) => ({
    value: topic,
    label,
  })),
  { value: 'pact.policy', label: 'pact.policy (not yet available)' },
];

export const prettyPayload = (raw: string): string => {
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw) as unknown;

    return JSON.stringify(parsed, null, 2);
  } catch {
    return raw;
  }
};

export const decodeAuditEventVariant = (
  topic: string,
  payloadJson: string
): AuditEventVariant => {
  if (!(topic in AUDIT_TOPIC_REGISTRY)) {
    return { kind: 'unknown', raw: payloadJson };
  }

  const entry = AUDIT_TOPIC_REGISTRY[topic as AuditTopic];
  const payload = entry.decode(payloadJson);

  return payload
    ? ({ kind: entry.kind, payload } as AuditEventVariant)
    : { kind: 'unknown', raw: payloadJson };
};
