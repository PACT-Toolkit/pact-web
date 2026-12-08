export type {
  BenchmarkBenchmarkRunBody as BenchmarkRun,
  BenchmarkListRunsResponse as BenchmarkRunsResponse,
} from '@/src/__codegen__/rest/benchmark';

export type TrendDateRange = '7d' | '30d' | '90d' | 'all';

export const TREND_DATE_RANGES: { label: string; value: TrendDateRange }[] = [
  { label: '7d', value: '7d' },
  { label: '30d', value: '30d' },
  { label: '90d', value: '90d' },
  { label: 'All', value: 'all' },
];

export function sinceUnixFromRange(range: TrendDateRange): number {
  if (range === 'all') return 0;
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;

  return Math.floor(Date.now() / 1000) - days * 86400;
}
