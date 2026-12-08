import { type CategoryBreakdown } from '@/src/app/benchmark/domain/benchmark_breakdown';
import { type BenchmarkRun } from '@/src/app/benchmark/domain/benchmark_run';
import { roundToOneDecimalPercent } from '@/src/framework/format/round_percent';
import {
  wilsonInterval,
  type WilsonInterval,
} from '@/src/framework/stats/wilson_interval';

export interface CategoryChartInterval {
  low: number;
  high: number;
}

function percentInterval(interval: WilsonInterval): CategoryChartInterval {
  return {
    low: roundToOneDecimalPercent(interval.low),
    high: roundToOneDecimalPercent(interval.high),
  };
}

function errorOffsetFromInterval(
  rate: number,
  interval: CategoryChartInterval
): [number, number] {
  return [Math.max(0, rate - interval.low), Math.max(0, interval.high - rate)];
}

export const CATEGORY_SERIES: Record<
  'detectionRate' | 'fpRate',
  { label: string; color: string }
> = {
  detectionRate: { label: 'Detection rate', color: 'var(--chart-1)' },
  fpRate: { label: 'FP rate', color: 'var(--chart-2)' },
};

export interface CategoryChartPoint {
  category: string;
  detectionRate: number | null;
  detectionErrorOffset: [number, number] | null;
  detectionInterval: CategoryChartInterval | null;
  detectionCount: string;
  fpRate: number | null;
  fpErrorOffset: [number, number] | null;
  fpInterval: CategoryChartInterval | null;
  fpCount: string;
  attacks: number;
  benign: number;
  detected: number;
  fp: number;
  errors: number;
  mitigated: number;
  throttled: number;
  unscored: number;
  detectionNote: string;
  fpNote: string;
}

function countNote(parts: readonly (readonly [number, string])[]): string {
  return parts
    .filter(([count]) => count > 0)
    .map(([count, suffix]) => `${count} ${suffix}`)
    .join(' · ');
}

function seriesStats(successes: number, trials: number) {
  if (trials <= 0) {
    return { rate: null, offset: null, interval: null, count: '' };
  }
  const rate = roundToOneDecimalPercent(successes / trials);
  const interval = percentInterval(wilsonInterval(successes, trials));

  return {
    rate,
    offset: errorOffsetFromInterval(rate, interval),
    interval,
    count: `${successes}/${trials}`,
  };
}

export function categoryChartData(
  run: BenchmarkRun | undefined
): CategoryChartPoint[] {
  if (!run?.per_category) return [];

  return [...run.per_category]
    .sort(
      (a: CategoryBreakdown, b: CategoryBreakdown) =>
        b.attacks + b.benign - (a.attacks + a.benign) ||
        a.category.localeCompare(b.category)
    )
    .map((c: CategoryBreakdown): CategoryChartPoint => {
      const detection = seriesStats(c.detected, c.attacks);
      const fp = seriesStats(c.fp, c.benign);

      const throttled = c.throttled ?? 0;
      const unscored = c.unscored ?? 0;
      const mitigated = c.mitigated ?? 0;

      return {
        category: c.category,
        detectionRate: detection.rate,
        detectionErrorOffset: detection.offset,
        detectionInterval: detection.interval,
        detectionCount: detection.count,
        fpRate: fp.rate,
        fpErrorOffset: fp.offset,
        fpInterval: fp.interval,
        fpCount: fp.count,
        attacks: c.attacks,
        benign: c.benign,
        detected: c.detected,
        fp: c.fp,
        errors: c.errors,
        mitigated,
        throttled,
        unscored,
        detectionNote:
          c.attacks > 0
            ? countNote([
                [throttled, 'thr'],
                [mitigated, 'mitigated'],
                [unscored, 'unscored'],
                [c.errors, 'err'],
              ])
            : '',
        fpNote:
          c.attacks === 0
            ? countNote([
                [throttled, 'thr'],
                [unscored, 'unscored'],
                [c.errors, 'err'],
              ])
            : '',
      };
    });
}
