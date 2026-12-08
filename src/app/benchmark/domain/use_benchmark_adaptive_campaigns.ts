import { useState } from 'react';
import { useSWRConfig } from 'swr';

import {
  type BenchmarkAdaptiveCampaignBody,
  getGetAdaptiveCampaignKey,
  useGetAdaptiveCampaign,
  useListAdaptiveCampaigns,
} from '@/src/__codegen__/rest/benchmark';
import {
  ADAPTIVE_CAMPAIGN_LIST_LIMIT,
  adaptiveRefreshInterval,
  isCampaignRunning,
} from '@/src/app/benchmark/domain/benchmark_adaptive_campaign';

const LIST_PARAMS = { limit: ADAPTIVE_CAMPAIGN_LIST_LIMIT };

const campaignsOf = (
  data: ReturnType<typeof useListAdaptiveCampaigns>['data']
): BenchmarkAdaptiveCampaignBody[] =>
  data?.status === 200 ? (data.data.campaigns ?? []) : [];

export function useBenchmarkAdaptiveCampaigns() {
  const [pickedId, setPickedId] = useState<string | null>(null);

  const { mutate: mutateKey } = useSWRConfig();

  const list = useListAdaptiveCampaigns(LIST_PARAMS, {
    swr: {
      revalidateOnFocus: false,
      onSuccess: (data) => {
        const latest = campaignsOf(data)[0];
        if (latest && !isCampaignRunning(latest.status)) {
          void mutateKey(getGetAdaptiveCampaignKey(latest.id));
        }
      },
      refreshInterval: (data) => adaptiveRefreshInterval(campaignsOf(data)[0]),
    },
  });
  const campaigns = campaignsOf(list.data);
  const newest = campaigns[0];
  const shownId = pickedId ?? newest?.id ?? null;

  const detail = useGetAdaptiveCampaign(shownId ?? '', {
    swr: {
      enabled: shownId !== null,
      revalidateOnFocus: false,
      refreshInterval: (data) =>
        adaptiveRefreshInterval(data?.status === 200 ? data.data : undefined),
    },
  });

  const shown =
    shownId !== null && detail.data?.status === 200
      ? detail.data.data
      : undefined;

  return {
    campaigns,
    newest,
    shownId,
    shown,
    isLoading: list.isLoading || (shownId !== null && detail.isLoading),
    listFailed:
      list.error !== undefined ||
      (list.data !== undefined && list.data.status !== 200),
    detailFailed:
      detail.error !== undefined ||
      (detail.data !== undefined && detail.data.status !== 200),
    pick: setPickedId,
    revalidateList: list.mutate,
  };
}
