import { type BenchmarkRun } from '@/src/app/benchmark/domain/benchmark_run';

export const STAGE_LATENCY_SERIES: Record<
  'p50Ms' | 'p99Ms',
  { label: string; color: string }
> = {
  p50Ms: { label: 'p50 latency', color: 'var(--chart-3)' },
  p99Ms: { label: 'p99 latency', color: 'var(--chart-4)' },
};

export interface StageLatencyChartPoint {
  layer: string;
  p50Ms: number;
  p99Ms: number;
  samples: number;
}

export function stageLatencyChartData(
  run: BenchmarkRun | undefined
): StageLatencyChartPoint[] {
  if (!run?.per_layer) return [];

  return run.per_layer.map((l) => ({
    layer: l.layer,
    p50Ms: l.p50_ms,
    p99Ms: l.p99_ms,
    samples: l.samples,
  }));
}
