import { useMemo } from 'react';

import { useGetBenchmarkCorpusLibrarySummary } from '@/src/__codegen__/rest/benchmark';
import { type BenchmarkCorpusDataset } from '@/src/app/benchmark/domain/benchmark_corpus_library';

export function useBenchmarkCorpusLibrary() {
  const { data, error, isLoading, isValidating } =
    useGetBenchmarkCorpusLibrarySummary({
      swr: { revalidateOnFocus: false },
    });

  const datasets = useMemo<BenchmarkCorpusDataset[]>(
    () => (data?.status === 200 ? (data.data.datasets ?? []) : []),
    [data]
  );

  const httpError =
    data && data.status !== 200
      ? new Error(`benchmark corpus library request failed (${data.status})`)
      : undefined;

  return {
    datasets,
    totalRows: data?.status === 200 ? (data.data.total_rows ?? 0) : 0,
    isLoading: isLoading || isValidating,
    error: error ?? httpError,
  };
}
