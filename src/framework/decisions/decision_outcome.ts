import { INPUT_TOO_LARGE_REASON } from '@/src/framework/decisions/input_too_large';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

export type DecisionTone = 'allow' | 'block' | 'canceled' | 'unknown';

export const decisionTone = (decision: string | undefined): DecisionTone => {
  switch (decision) {
    case 'allow':
    case 'block':
    case 'canceled':
      return decision;
    default:
      return 'unknown';
  }
};

const DECISION_LABEL: Record<Exclude<DecisionTone, 'unknown'>, string> = {
  allow: 'Allow',
  block: 'Block',
  canceled: 'Canceled',
};

export const decisionLabel = (decision: string): string => {
  const tone = decisionTone(decision);

  return tone === 'unknown' ? decision : DECISION_LABEL[tone];
};

const CLIENT_CANCELED_DESCRIPTION = 'Caller disconnected before a verdict';
export const CLASSIFIER_INPUT_TOO_LARGE_DESCRIPTION =
  "Input exceeds the classifier's size limit - fail closed";
export const CLASSIFIER_SATURATED_DESCRIPTION =
  'Classifier at capacity - retry later';
const INPUT_TOO_LARGE_DESCRIPTION =
  'Input exceeds the gateway size limit - rejected before any stage ran';
const REASON_DESCRIPTION = new Map<string, string>([
  [INPUT_TOO_LARGE_REASON, INPUT_TOO_LARGE_DESCRIPTION],
  ['client_canceled', CLIENT_CANCELED_DESCRIPTION],
  ['classifier_input_too_large', CLASSIFIER_INPUT_TOO_LARGE_DESCRIPTION],
  ['classifier_saturated', CLASSIFIER_SATURATED_DESCRIPTION],
]);

export const reasonCodeDescription = (
  reason: string | undefined
): string | undefined => REASON_DESCRIPTION.get(reason ?? '');

export const decisionReasonDescription = (
  payload: DecisionPayload
): string | undefined =>
  payload.decision === 'canceled'
    ? CLIENT_CANCELED_DESCRIPTION
    : reasonCodeDescription(payload.reason);
