import { parseDecisionPayload } from '@/src/lib/decisions/decision_payload';

export type {
  DecisionPayload,
  FilterDecision,
} from '@/src/lib/decisions/decision_payload';

export const PAGE_SIZE = 25;

export const parsePayload = parseDecisionPayload;
