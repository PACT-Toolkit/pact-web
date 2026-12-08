import { useMemo } from 'react';

import { useGetAuditStats } from '@/src/__codegen__/rest/audit';
import {
  type DecisionStatsFilter,
  decisionStatsPollingConfig,
  normalizeDecisionStats,
} from '@/src/app/audit/domain/audit_decision_stats_access';
import { isForbiddenError, isNonForbiddenFailure } from '@/src/framework/http';

export const STATS_REFRESH_MS = 30_000;

export type FilterDecisionStats = DecisionStatsFilter;

export const useFilterDecisionStats = () => {
  const { data, error, isLoading, isValidating, mutate } = useGetAuditStats(
    undefined,
    {
      swr: {
        ...decisionStatsPollingConfig(STATS_REFRESH_MS),
        revalidateOnFocus: false,
        keepPreviousData: true,
      },
    }
  );

  const total = data?.status === 200 ? (data.data.total ?? 0) : 0;
  const { canceled, filter } = useMemo(
    () => normalizeDecisionStats(data?.status === 200 ? data.data : undefined),
    [data]
  );

  const forbidden = isForbiddenError(data);

  const failed = isNonForbiddenFailure(data);

  return {
    total,
    canceled,
    filter,
    error: Boolean(error) || failed,
    forbidden,
    isLoading,
    isValidating,
    mutate,
  };
};
