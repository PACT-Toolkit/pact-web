import { type CheckResponse } from '@/src/app/test_lab/domain/test_lab_check';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

export const checkResponseToDecisionPayload = (
  data: CheckResponse
): DecisionPayload => ({
  decision: data.decision,
  reason: data.reason,
  filter: data.filter && {
    verdict: data.filter.verdict,
    rule_id: data.filter.rule_id,
    shadow: data.filter.shadow,
  },
  classifier: data.classifier,
  redactor: data.redactor && {
    verdict: data.redactor.verdict,
    spans: data.redactor.spans,
  },
});
