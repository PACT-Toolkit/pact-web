import { type BenchmarkRun } from '@/src/app/benchmark/domain/benchmark_run';

export interface TimingCompletenessLayerView {
  layer: string;
  rowsWithSignal: number;
  rowsMissingDuration: number;
  missing: boolean;
}

export interface TimingCompletenessStagesView {
  rowsMissing: number;
  rowsTotal: number;
  missing: boolean;
}

export type TimingCompletenessView =
  | { recorded: false }
  | {
      recorded: true;
      layers: TimingCompletenessLayerView[];
      stages: TimingCompletenessStagesView;
    };

export function timingCompletenessView(
  run: BenchmarkRun | undefined
): TimingCompletenessView {
  const summary = run?.timing_completeness;
  if (!summary) return { recorded: false };

  return {
    recorded: true,
    layers: summary.layers.map((l) => ({
      layer: l.layer,
      rowsWithSignal: l.rows_with_signal,
      rowsMissingDuration: l.rows_missing_duration,
      missing: l.rows_missing_duration > 0,
    })),
    stages: {
      rowsMissing: summary.rows_missing_stages,
      rowsTotal: summary.rows_total,
      missing: summary.rows_missing_stages > 0,
    },
  };
}
