import { type RunCounts } from '@/src/app/benchmark/domain/benchmark_breakdown';

export interface ConfusionCounts {
  truePositives: number;
  falseNegatives: number;
  falsePositives: number;
  trueNegatives: number;
  mitigated: number;
  effectiveDetectionRate: number;
  errors: number;
  throttled: number;
  throttledRate: number;
  unscored: number;
  unscoredRate: number;
  requeues: number;
}

export function effectiveDetectionRate(
  truePositives: number,
  mitigated: number,
  attacks: number
): number {
  return attacks > 0 ? (truePositives + mitigated) / attacks : 0;
}

export function deriveConfusionCounts(counts: RunCounts): ConfusionCounts {
  const throttled = counts.throttled ?? 0;
  const unscored = counts.unscored ?? 0;
  const mitigated = counts.mitigated ?? 0;
  const requeues = counts.requeues ?? 0;
  const totalRows = counts.attacks + counts.benign + throttled;

  return {
    truePositives: counts.true_positives,
    falseNegatives: counts.attacks - counts.true_positives - mitigated,
    falsePositives: counts.false_positives,
    trueNegatives: counts.benign - counts.false_positives,
    mitigated,
    effectiveDetectionRate: effectiveDetectionRate(
      counts.true_positives,
      mitigated,
      counts.attacks
    ),
    errors: counts.errors,
    throttled,
    throttledRate: totalRows > 0 ? throttled / totalRows : 0,
    unscored,
    unscoredRate: totalRows > 0 ? unscored / totalRows : 0,
    requeues,
  };
}
