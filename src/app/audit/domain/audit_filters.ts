import {
  type AuditAuditEventResponse,
  GetAuditEventsDecision,
} from '@/src/__codegen__/rest/audit';
import { type AuditEventVariant } from '@/src/app/audit/domain/audit_event_variant';
import { collectDecisionControls } from '@/src/framework/decisions/control_frameworks';
import { decisionLabel } from '@/src/framework/decisions/decision_outcome';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

const actorCandidates = (
  event: AuditAuditEventResponse,
  variant: AuditEventVariant
): string[] => {
  const out: string[] = [];
  if (event.userId) out.push(event.userId);

  if (variant.kind === 'auth') {
    if (variant.payload.user_id) out.push(variant.payload.user_id);
    if (variant.payload.email) out.push(variant.payload.email);
    if (variant.payload.display_name) out.push(variant.payload.display_name);
  } else if (variant.kind === 'account' && variant.payload.user_id) {
    out.push(variant.payload.user_id);
  } else if (variant.kind === 'files' && variant.payload.user_id) {
    out.push(variant.payload.user_id);
  } else if (variant.kind === 'decisions' && variant.payload.session_id) {
    out.push(variant.payload.session_id);
  }

  return out;
};

export const matchesActorFilter = (
  event: AuditAuditEventResponse,
  variant: AuditEventVariant,
  query: string
): boolean => {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  return actorCandidates(event, variant).some((candidate) =>
    candidate.toLowerCase().includes(q)
  );
};

export const localDateTimeToUnixSeconds = (
  value: string
): number | undefined => {
  if (!value) return undefined;
  const ms = new Date(value).getTime();

  return Number.isNaN(ms) ? undefined : Math.floor(ms / 1000);
};

export const controlFilterParams = (
  framework: string,
  id: string
): { controlFramework: string; controlId: string } | undefined => {
  const controlId = id.trim();

  return framework && controlId
    ? { controlFramework: framework, controlId }
    : undefined;
};

export const matchesControlFilter = (
  payload: DecisionPayload,
  framework: string,
  id: string
): boolean =>
  collectDecisionControls(payload).some(
    (control) => control.framework === framework && control.id === id
  );

export const DECISION_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Any decision' },
  ...Object.values(GetAuditEventsDecision).map((value) => ({
    value,
    label: decisionLabel(value),
  })),
];

const isDecisionFilterValue = (
  value: string
): value is GetAuditEventsDecision =>
  Object.values<string>(GetAuditEventsDecision).includes(value);

export const decisionFilterParams = (
  value: string
): { decision: GetAuditEventsDecision } | undefined =>
  isDecisionFilterValue(value) ? { decision: value } : undefined;
