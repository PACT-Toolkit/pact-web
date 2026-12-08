import { type ComplianceDecision } from '@/src/lib/decisions/decision_payload';

const COMPLIANCE_VERDICT_LABELS: Record<
  NonNullable<ComplianceDecision['verdict']>,
  string
> = {
  compliant: 'Compliant',
  deviating: 'Deviating',
};

export const complianceVerdictLabel = (
  verdict: ComplianceDecision['verdict']
): string | undefined =>
  verdict ? COMPLIANCE_VERDICT_LABELS[verdict] : undefined;

export type ComplianceBadgeTone = 'emerald' | 'amber';

export const complianceBadgeTone = (
  verdict: NonNullable<ComplianceDecision['verdict']>
): ComplianceBadgeTone => (verdict === 'deviating' ? 'amber' : 'emerald');
