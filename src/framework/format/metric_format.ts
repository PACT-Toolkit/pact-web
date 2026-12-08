import { formatPercent } from '@/src/framework/format/format_percent';

export type MetricFormat = 'percent' | 'ms';

export function formatMetric(value: number, format: MetricFormat): string {
  if (format === 'percent') return formatPercent(value, { digits: 1 });

  return `${value.toFixed(1)} ms`;
}

export function formatDelta(delta: number, format: MetricFormat): string {
  const sign = delta > 0 ? '+' : '';
  if (format === 'percent') {
    const magnitude = formatPercent(delta, { digits: 1 }).replace('%', '');

    return `${sign}${magnitude} pp`;
  }

  return `${sign}${delta.toFixed(1)} ms`;
}
