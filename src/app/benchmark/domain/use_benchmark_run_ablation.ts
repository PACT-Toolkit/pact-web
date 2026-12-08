import { useMemo } from 'react';

import { useGetBenchmarkRunAblation } from '@/src/__codegen__/rest/benchmark';
import {
  describeAblationState,
  type AblationCardState,
} from '@/src/app/benchmark/domain/benchmark_ablation';

export function useBenchmarkRunAblation(runId: string): AblationCardState {
  const { data, error } = useGetBenchmarkRunAblation(runId, {
    swr: { revalidateOnFocus: false },
  });

  return useMemo(() => describeAblationState(data, error), [data, error]);
}
