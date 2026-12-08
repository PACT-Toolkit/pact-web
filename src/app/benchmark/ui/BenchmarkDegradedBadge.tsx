import { DEGRADED_TOOLTIP } from '@/src/app/benchmark/domain/benchmark_degraded';

export const BenchmarkDegradedBadge = () => (
  <span
    data-testid="benchmark-degraded-badge"
    title={DEGRADED_TOOLTIP}
    className="rounded-sm bg-warning/15 px-1.5 py-0.5 font-mono text-xs text-warning"
  >
    degraded
  </span>
);
