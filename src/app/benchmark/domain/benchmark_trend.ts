import { type BenchmarkRun } from '@/src/app/benchmark/domain/benchmark_run';
import { roundToOneDecimalPercent } from '@/src/framework/format/round_percent';
import { wilsonIntervalForCounts } from '@/src/framework/stats/wilson_interval';

export interface TrendChartPoint {
  ran_at: number;
  detection_rate: number;
  fp_rate: number;
  row_count: number;
  corpus_version: string;
  engine: string;
  gateway_version: string;
  detection_band?: [number, number];
  fp_band?: [number, number];
}

interface TrendSeriesEntry {
  label: string;
  color: string;
}

export const TREND_SERIES: Record<
  'detection_rate' | 'fp_rate',
  TrendSeriesEntry
> = {
  detection_rate: { label: 'Detection rate', color: 'var(--chart-1)' },
  fp_rate: { label: 'FP rate', color: 'var(--chart-2)' },
};

function bandToPercentTuple(
  interval: { low: number; high: number } | undefined
): [number, number] | undefined {
  if (!interval) return undefined;

  return [
    roundToOneDecimalPercent(interval.low),
    roundToOneDecimalPercent(interval.high),
  ];
}

export function trendChartData(
  runs: readonly BenchmarkRun[]
): TrendChartPoint[] {
  return [...runs]
    .sort((a, b) => a.ran_at - b.ran_at)
    .map((r) => ({
      ran_at: r.ran_at,
      detection_rate: roundToOneDecimalPercent(r.detection_rate),
      fp_rate: roundToOneDecimalPercent(r.fp_rate),
      row_count: r.row_count,
      corpus_version: r.corpus_version,
      engine: r.engine,
      gateway_version: r.gateway_version,
      detection_band: bandToPercentTuple(
        wilsonIntervalForCounts(r.counts?.true_positives, r.counts?.attacks)
      ),
      fp_band: bandToPercentTuple(
        wilsonIntervalForCounts(r.counts?.false_positives, r.counts?.benign)
      ),
    }));
}

export function formatConfidenceBand(
  band: [number, number] | undefined
): string | null {
  if (!band) return null;

  return `${band[0]}%-${band[1]}%`;
}

export interface LatencyChartPoint {
  ran_at: number;
  p50_latency: number;
  p99_latency: number;
  row_count: number;
  corpus_version: string;
  engine: string;
  gateway_version: string;
}

export const LATENCY_SERIES: Record<
  'p50_latency' | 'p99_latency',
  TrendSeriesEntry
> = {
  p50_latency: { label: 'p50 latency', color: 'var(--chart-3)' },
  p99_latency: { label: 'p99 latency', color: 'var(--chart-4)' },
};

export function latencyChartData(
  runs: readonly BenchmarkRun[]
): LatencyChartPoint[] {
  return [...runs]
    .sort((a, b) => a.ran_at - b.ran_at)
    .map((r) => ({
      ran_at: r.ran_at,
      p50_latency: r.p50_latency,
      p99_latency: r.p99_latency,
      row_count: r.row_count,
      corpus_version: r.corpus_version,
      engine: r.engine,
      gateway_version: r.gateway_version,
    }));
}
