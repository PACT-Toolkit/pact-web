import { type CelDecision } from '@/src/lib/decisions/decision_payload';

const CEL_SKIPPED_REASON_LABELS: Record<
  NonNullable<CelDecision['skipped_reason']>,
  string
> = {
  cel_stage_timeout: 'stage timeout',
  cel_rule_timeout: 'rule timeout',
  cel_rule_error: 'rule error',
};

export const celSkippedReasonLabel = (
  reason: CelDecision['skipped_reason']
): string | undefined =>
  reason ? CEL_SKIPPED_REASON_LABELS[reason] : undefined;
