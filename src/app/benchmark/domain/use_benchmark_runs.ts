import { useMemo } from 'react';

import { useListBenchmarkRuns } from '@/src/__codegen__/rest/benchmark';
import {
  type BenchmarkRun,
  type TrendDateRange,
  sinceUnixFromRange,
} from '@/src/app/benchmark/domain/benchmark_run';

const RUNS_LIMIT = 200;

export function useBenchmarkRuns(dateRange: TrendDateRange) {
  const params = useMemo(() => {
    const since = sinceUnixFromRange(dateRange);

    return since > 0
      ? { limit: RUNS_LIMIT, since_unix: since }
      : { limit: RUNS_LIMIT };
  }, [dateRange]);

  const { data, error, isLoading, isValidating } = useListBenchmarkRuns(
    params,
    { swr: { revalidateOnFocus: false } }
  );

  const runs = useMemo<BenchmarkRun[]>(
    () =>
      data?.status === 200
        ? [...(data.data.runs ?? [])].sort((a, b) => a.ran_at - b.ran_at)
        : [],
    [data]
  );

  const httpError =
    data && data.status !== 200
      ? new Error(`benchmark runs request failed (${data.status})`)
      : undefined;

  return {
    runs,
    total: data?.status === 200 ? (data.data.total ?? 0) : 0,
    isLoading: isLoading || isValidating,
    error: error ?? httpError,
  };
}
