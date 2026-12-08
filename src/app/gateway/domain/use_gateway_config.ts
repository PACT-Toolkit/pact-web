import { useGetConfig } from '@/src/__codegen__/rest/config';

const REFRESH_INTERVAL_MS = 15_000;

export function useGatewayConfig() {
  const { data, error, isLoading, isValidating, mutate } = useGetConfig({
    swr: {
      refreshInterval: REFRESH_INTERVAL_MS,
      revalidateOnFocus: false,
    },
  });

  const config = data?.status === 200 ? data.data : undefined;

  const httpError =
    data && data.status !== 200
      ? new Error(`gateway config request failed (${data.status})`)
      : undefined;

  return {
    config,
    error: error ?? httpError,
    isLoading,
    isValidating,
    mutate,
  };
}
