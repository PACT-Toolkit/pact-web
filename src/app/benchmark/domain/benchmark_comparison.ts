import { deriveConfusionCounts } from '@/src/app/benchmark/domain/benchmark_confusion';
import { DEGRADED_NOT_QUOTABLE_REASON } from '@/src/app/benchmark/domain/benchmark_degraded';
import { type BenchmarkRun } from '@/src/app/benchmark/domain/benchmark_run';
import { abbreviateHash } from '@/src/framework/format/abbreviate_hash';
import {
  formatMetric,
  type MetricFormat,
} from '@/src/framework/format/metric_format';
import { formatRunTimestamp } from '@/src/framework/format/run_timestamp';

export type MetricGoal = 'higher-better' | 'lower-better';

export type DeltaDirection = 'improved' | 'regressed' | 'neutral';

interface MetricDef {
  key: 'detection_rate' | 'fp_rate' | 'p50_latency' | 'p99_latency';
  label: string;
  format: MetricFormat;
  goal: MetricGoal;
}

export const COMPARISON_METRICS: readonly MetricDef[] = [
  {
    key: 'detection_rate',
    label: 'Detection rate',
    format: 'percent',
    goal: 'higher-better',
  },
  {
    key: 'fp_rate',
    label: 'False-positive rate',
    format: 'percent',
    goal: 'lower-better',
  },
  {
    key: 'p50_latency',
    label: 'p50 latency',
    format: 'ms',
    goal: 'lower-better',
  },
  {
    key: 'p99_latency',
    label: 'p99 latency',
    format: 'ms',
    goal: 'lower-better',
  },
];

export interface ComparisonMetric {
  key: MetricDef['key'];
  label: string;
  format: MetricFormat;
  goal: MetricGoal;
  baseline: number;
  baselineDefined: boolean;
  candidate: number;
  candidateDefined: boolean;
  delta: number | null;
  deltaDirection: DeltaDirection;
}

function classifyDelta(delta: number, goal: MetricGoal): DeltaDirection {
  if (delta === 0) return 'neutral';
  const isBetter = goal === 'higher-better' ? delta > 0 : delta < 0;

  return isBetter ? 'improved' : 'regressed';
}

export const UNSCORED_SHARE_LIMIT = 0.1;

export function unscoredShare(run: BenchmarkRun): number {
  return run.counts ? deriveConfusionCounts(run.counts).unscoredRate : 0;
}

export function unscoredShareExceedsLimit(run: BenchmarkRun): boolean {
  return unscoredShare(run) > UNSCORED_SHARE_LIMIT;
}

export function ratesQuotable(run: BenchmarkRun): boolean {
  return !run.degraded && !unscoredShareExceedsLimit(run);
}

export function detectionRateDefined(run: BenchmarkRun): boolean {
  return (
    (run.counts === undefined || run.counts.attacks > 0) && ratesQuotable(run)
  );
}

export function fpRateDefined(run: BenchmarkRun): boolean {
  return (
    (run.counts === undefined || run.counts.benign > 0) && ratesQuotable(run)
  );
}

function rateDefined(key: MetricDef['key'], run: BenchmarkRun): boolean {
  if (key === 'detection_rate') return detectionRateDefined(run);
  if (key === 'fp_rate') return fpRateDefined(run);

  return true;
}

export function formatRate(
  value: number,
  format: MetricFormat,
  defined: boolean
): string {
  return defined ? formatMetric(value, format) : 'n/a';
}

export function corporaMismatched(
  baseline: BenchmarkRun,
  candidate: BenchmarkRun
): boolean {
  return baseline.corpus_version !== candidate.corpus_version;
}

export function notQuotableReasons(
  baseline: BenchmarkRun,
  candidate: BenchmarkRun
): string[] {
  return (
    [
      ['Baseline', baseline],
      ['Candidate', candidate],
    ] as const
  ).flatMap(([role, run]) => {
    const reasons: string[] = [];
    if (run.degraded) {
      reasons.push(`${role}: ${DEGRADED_NOT_QUOTABLE_REASON}`);
    }
    if (unscoredShareExceedsLimit(run)) {
      reasons.push(
        `${role}: ${formatMetric(unscoredShare(run), 'percent')} of rows unscored (limit ${formatMetric(UNSCORED_SHARE_LIMIT, 'percent')}) - detection and false-positive rates are not quotable.`
      );
    }

    return reasons;
  });
}

export function compareRuns(
  baseline: BenchmarkRun,
  candidate: BenchmarkRun
): ComparisonMetric[] {
  return COMPARISON_METRICS.map((m) => {
    const baselineDefined = rateDefined(m.key, baseline);
    const candidateDefined = rateDefined(m.key, candidate);
    const baseValue = baseline[m.key];
    const candidateValue = candidate[m.key];
    const delta =
      baselineDefined && candidateDefined ? candidateValue - baseValue : null;

    return {
      key: m.key,
      label: m.label,
      format: m.format,
      goal: m.goal,
      baseline: baseValue,
      baselineDefined,
      candidate: candidateValue,
      candidateDefined,
      delta,
      deltaDirection: delta === null ? 'neutral' : classifyDelta(delta, m.goal),
    };
  });
}

export function defaultComparisonPair(
  runs: BenchmarkRun[]
): { baselineId: string; candidateId: string } | null {
  if (runs.length < 2) return null;

  const byNewest = [...runs].sort((a, b) => b.ran_at - a.ran_at);
  const candidate = byNewest[0];
  const baseline =
    byNewest.find((r) => r.engine !== candidate.engine) ?? byNewest[1];

  return { baselineId: baseline.id, candidateId: candidate.id };
}

export interface ComparisonDeltaBar {
  key: MetricDef['key'];
  fraction: number;
  direction: 'positive' | 'negative' | 'neutral';
}

export function comparisonDeltaBars(
  metrics: readonly ComparisonMetric[]
): ComparisonDeltaBar[] {
  const maxAbsDeltaByFormat = new Map<MetricFormat, number>();
  for (const m of metrics) {
    if (m.delta === null) continue;
    const current = maxAbsDeltaByFormat.get(m.format) ?? 0;
    maxAbsDeltaByFormat.set(m.format, Math.max(current, Math.abs(m.delta)));
  }

  return metrics.map((m): ComparisonDeltaBar => {
    if (m.delta === null)
      return { key: m.key, fraction: 0, direction: 'neutral' };

    const maxAbsDelta = maxAbsDeltaByFormat.get(m.format) ?? 0;

    return {
      key: m.key,
      fraction: maxAbsDelta === 0 ? 0 : Math.abs(m.delta) / maxAbsDelta,
      direction:
        m.delta === 0 ? 'neutral' : m.delta > 0 ? 'positive' : 'negative',
    };
  });
}

export function runRowCountLabel(run: BenchmarkRun): string {
  if (!run.counts) return `${run.row_count} rows`;

  return `${run.row_count} rows · ${run.counts.attacks} attacks / ${run.counts.benign} benign`;
}

export function runOptionLabel(run: BenchmarkRun): string {
  return `${run.engine} · ${abbreviateHash(run.corpus_version)} · ${run.gateway_version} · ${formatRunTimestamp(run.ran_at)} · ${runRowCountLabel(run)}`;
}
