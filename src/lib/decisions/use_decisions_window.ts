import { useMemo } from 'react';

import {
  useGetAuditEvents,
  type AuditAuditEventResponse,
} from '@/src/__codegen__/rest/audit';

const FETCH_WINDOW_SIZE = 200;
const REFRESH_INTERVAL_MS = 30_000;

export const useDecisionsWindow = () => {
  const params = useMemo(
    () => ({
      topic: 'pact.decisions',
      limit: FETCH_WINDOW_SIZE,
    }),
    []
  );

  const { data, error, isLoading, isValidating, mutate } = useGetAuditEvents(
    params,
    {
      swr: {
        refreshInterval: REFRESH_INTERVAL_MS,
        revalidateOnFocus: false,
        keepPreviousData: true,
      },
    }
  );

  const events: AuditAuditEventResponse[] = useMemo(
    () => (data?.status === 200 ? (data.data.events ?? []) : []),
    [data]
  );

  return {
    events,
    error: Boolean(error),
    isLoading,
    isValidating,
    refresh: () => {
      void mutate();
    },
  };
};
