import { useMemo } from 'react';

import { useGetAuditPolicyEvents } from '@/src/__codegen__/rest/audit';

const FETCH_WINDOW_SIZE = 200;
const REFRESH_INTERVAL_MS = 30_000;

export function usePolicyEvents() {
  const params = useMemo(() => ({ limit: FETCH_WINDOW_SIZE }), []);

  const { data, error, isLoading, isValidating, mutate } =
    useGetAuditPolicyEvents(params, {
      swr: {
        refreshInterval: REFRESH_INTERVAL_MS,
        revalidateOnFocus: false,
        keepPreviousData: true,
      },
    });

  const events = useMemo(
    () => (data?.status === 200 ? (data.data.events ?? []) : []),
    [data]
  );

  const httpError =
    data && data.status !== 200
      ? new Error(`policy events request failed (${data.status})`)
      : undefined;

  return {
    events,
    error: error ?? httpError,
    isLoading,
    isValidating,
    mutate,
  };
}
