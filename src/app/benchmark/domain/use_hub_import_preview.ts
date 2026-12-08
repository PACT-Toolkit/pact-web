import { useMemo, useState } from 'react';

import {
  useInspectBenchmarkImport,
  type InspectBenchmarkImportQueryResult,
} from '@/src/__codegen__/rest/benchmark';
import {
  buildPreviewParams,
  describeHubImportError,
  hubDatasetIdentityKey,
  NO_LABEL_COLUMN,
  normalizeDetectedColumn,
  type HubDatasetIdentity,
  type HubDatasetPreview,
} from '@/src/app/benchmark/domain/benchmark_import';

interface HeldResponse {
  datasetKey: string;
  response: InspectBenchmarkImportQueryResult;
}

interface HubImportPreviewState {
  preview: HubDatasetPreview | undefined;
  errorMessage: string | undefined;
  isLoading: boolean;
  isValidating: boolean;
}

export function useHubImportPreview(
  identity: HubDatasetIdentity | null,
  labelColumnSelection: string | null,
  scoreThresholdOverride: number | null
): HubImportPreviewState {
  const datasetKey = identity ? hubDatasetIdentityKey(identity) : null;
  const [held, setHeld] = useState<HeldResponse | null>(null);

  const heldPreview =
    held?.datasetKey === datasetKey && held.response.status === 200
      ? held.response.data
      : undefined;
  const scoreColumn =
    labelColumnSelection !== null && labelColumnSelection !== NO_LABEL_COLUMN
      ? null
      : normalizeDetectedColumn(heldPreview?.score_column);

  const params = useMemo(
    () =>
      identity
        ? buildPreviewParams(
            identity,
            labelColumnSelection,
            scoreColumn,
            scoreThresholdOverride
          )
        : null,
    [identity, labelColumnSelection, scoreColumn, scoreThresholdOverride]
  );

  const { data, isLoading, isValidating } = useInspectBenchmarkImport(
    params ?? { slug: '' },
    { swr: { enabled: params !== null, revalidateOnFocus: false } }
  );

  if (
    datasetKey !== null &&
    data !== undefined &&
    (held?.datasetKey !== datasetKey || held.response !== data)
  ) {
    setHeld({ datasetKey, response: data });
  }

  const response =
    data ?? (held?.datasetKey === datasetKey ? held?.response : undefined);

  return {
    preview: response?.status === 200 ? response.data : undefined,
    errorMessage:
      response && response.status !== 200
        ? describeHubImportError(response.status, response.data)
        : undefined,
    isLoading: isLoading && response === undefined,
    isValidating,
  };
}
