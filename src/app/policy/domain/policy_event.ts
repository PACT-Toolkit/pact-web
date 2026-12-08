import {
  type AuditPolicyEventResponse,
  type AuditQueryPolicyEventsResponse,
} from '@/src/__codegen__/rest/audit';

export type PolicyEvent = AuditPolicyEventResponse;
export type PolicyEventsResponse = AuditQueryPolicyEventsResponse;

export const isPolicyEventDenied = (event: PolicyEvent): boolean =>
  event.decision === 'block';

export const policyEventVerdict = (event: PolicyEvent): string =>
  event.policy?.verdict ?? (isPolicyEventDenied(event) ? 'denied' : 'allowed');
