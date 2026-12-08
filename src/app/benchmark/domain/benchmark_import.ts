import {
  type BenchmarkBenchmarkImportPreviewResponse as HubDatasetPreview,
  type BenchmarkBenchmarkImportRequest,
  type BenchmarkBenchmarkImportRequestLabelValues as HubImportLabelValues,
  type InspectBenchmarkImportParams as HubImportPreviewParams,
} from '@/src/__codegen__/rest/benchmark';
import {
  type DistinctLabelValuesOutcome,
  type LabelDecision,
} from '@/src/app/benchmark/domain/benchmark_corpus_mapping';
import {
  describeHttpFailure,
  extractServerErrorMessage,
} from '@/src/framework/http';

export type {
  BenchmarkBenchmarkHubImportSummary as HubImportSummary,
  BenchmarkBenchmarkImportPreviewResponse as HubDatasetPreview,
  BenchmarkBenchmarkImportRequestLabelValues as HubImportLabelValues,
  InspectBenchmarkImportParams as HubImportPreviewParams,
} from '@/src/__codegen__/rest/benchmark';

export type HubImportRequestDraft = Omit<
  BenchmarkBenchmarkImportRequest,
  'gateway_url'
>;

export interface HubDatasetIdentity {
  slug: string;
  split: string;
  config: string;
  revision: string;
}

export function hubDatasetIdentityKey(identity: HubDatasetIdentity): string {
  return JSON.stringify([
    identity.slug.trim(),
    identity.split.trim(),
    identity.config.trim(),
    identity.revision.trim(),
  ]);
}

export function describeHubImportError(
  status: number,
  data: string | { code?: string; error?: string } | undefined
): string {
  if (status === 403) {
    return 'This dataset is gated - the benchmark service has no access to it.';
  }
  if (status === 404) {
    return 'Dataset, config, or split not found.';
  }
  if (status === 504) {
    return 'The dataset took too long to inspect. Try again - the first read of a dataset can be slow.';
  }

  const serverMessage = extractServerErrorMessage(data);
  if (serverMessage) return serverMessage;
  if (status === 502 || status === 503) {
    return `The benchmark service failed to handle the request (HTTP ${status}). Try again.`;
  }

  return describeHttpFailure(status, data);
}

export const NO_LABEL_COLUMN = '__none__';

export function buildPreviewParams(
  identity: HubDatasetIdentity,
  labelColumnSelection: string | null,
  scoreColumn: string | null,
  scoreThreshold: number | null
): HubImportPreviewParams {
  const params: HubImportPreviewParams = { slug: identity.slug.trim() };
  if (identity.split.trim()) params.split = identity.split.trim();
  if (identity.config.trim()) params.config = identity.config.trim();
  if (identity.revision.trim()) params.revision = identity.revision.trim();
  if (labelColumnSelection && labelColumnSelection !== NO_LABEL_COLUMN) {
    params.label_column = labelColumnSelection;
  }
  if (scoreColumn !== null && scoreThreshold !== null) {
    params.score_column = scoreColumn;
    params.score_threshold = scoreThreshold;
  }

  return params;
}

export function normalizeDetectedColumn(
  value: string | undefined
): string | null {
  return value && value.trim().length > 0 ? value : null;
}

export interface HubImportSelections {
  textColumn: string | null;
  labelColumn: string | null;
  assumeLabel: 'allow' | 'block' | null;
  scoreThreshold: number | null;
}

export interface ResolvedHubImportMapping {
  textColumn: string | null;
  labelColumn: string | null;
  scoreColumn: string | null;
  scoreThreshold: number | null;
  assumeLabel: 'allow' | 'block' | null;
  textColumnAutoDetected: boolean;
  labelColumnAutoDetected: boolean;
  assumeLabelAutoDetected: boolean;
  scoreThresholdAutoDetected: boolean;
}

function toAssumeLabel(value: string | undefined): 'allow' | 'block' | null {
  return value === 'allow' || value === 'block' ? value : null;
}

export function resolveHubImportMapping(
  preview: HubDatasetPreview | undefined,
  selections: HubImportSelections
): ResolvedHubImportMapping {
  const detectedText = normalizeDetectedColumn(preview?.detected_text_column);
  const detectedLabel = normalizeDetectedColumn(preview?.detected_label_column);
  const suggestedAssume = toAssumeLabel(preview?.suggested_assume_label);

  const labelColumn =
    selections.labelColumn === NO_LABEL_COLUMN
      ? null
      : (selections.labelColumn ?? detectedLabel);

  const scoreColumn =
    labelColumn === null
      ? normalizeDetectedColumn(preview?.score_column)
      : null;
  const scoreThreshold =
    scoreColumn === null
      ? null
      : (selections.scoreThreshold ?? preview?.suggested_threshold ?? null);

  return {
    textColumn: selections.textColumn ?? detectedText,
    labelColumn,
    scoreColumn,
    scoreThreshold,
    assumeLabel:
      labelColumn === null && scoreColumn === null
        ? (selections.assumeLabel ?? suggestedAssume)
        : null,
    textColumnAutoDetected:
      selections.textColumn === null && detectedText !== null,
    labelColumnAutoDetected:
      selections.labelColumn === null && detectedLabel !== null,
    assumeLabelAutoDetected:
      labelColumn === null &&
      scoreColumn === null &&
      selections.assumeLabel === null &&
      suggestedAssume !== null,
    scoreThresholdAutoDetected:
      scoreColumn !== null && selections.scoreThreshold === null,
  };
}

function toLabelDecision(value: string | undefined): LabelDecision {
  return value === 'allow' || value === 'block' ? value : 'skip';
}

export function previewToDistinctValues(
  preview: HubDatasetPreview,
  labelColumn: string | null
): DistinctLabelValuesOutcome | null {
  if (labelColumn === null) return null;

  const defaultDecisions: Record<string, LabelDecision> = {};
  for (const value of preview.label_values) {
    defaultDecisions[value] = toLabelDecision(
      preview.suggested_label_values[value]
    );
  }

  return { ok: true, values: preview.label_values, defaultDecisions };
}

export function normalizeLabelValueKey(value: string): string {
  return value.trim().toLowerCase();
}

export interface BuildImportRequestArgs {
  identity: HubDatasetIdentity;
  textColumn: string | null;
  labelColumn: string | null;
  valueDecisions: Record<string, LabelDecision>;
  scoreColumn: string | null;
  scoreThreshold: number | null;
  assumeLabel: 'allow' | 'block' | null;
}

export function buildImportRequest(
  args: BuildImportRequestArgs
): HubImportRequestDraft {
  const {
    identity,
    textColumn,
    labelColumn,
    scoreColumn,
    scoreThreshold,
    valueDecisions,
    assumeLabel,
  } = args;
  const useScore = scoreColumn !== null && !labelColumn;

  const label_values: HubImportLabelValues = {};
  for (const [rawValue, decision] of Object.entries(valueDecisions)) {
    label_values[normalizeLabelValueKey(rawValue)] = decision;
  }

  return {
    slug: identity.slug.trim(),
    ...(identity.split.trim() ? { split: identity.split.trim() } : {}),
    ...(identity.config.trim() ? { config: identity.config.trim() } : {}),
    ...(identity.revision.trim() ? { revision: identity.revision.trim() } : {}),
    ...(textColumn ? { text_column: textColumn } : {}),
    ...(labelColumn ? { label_column: labelColumn } : {}),
    ...(Object.keys(label_values).length > 0 ? { label_values } : {}),
    ...(useScore ? { score_column: scoreColumn } : {}),
    ...(useScore && scoreThreshold !== null
      ? { score_threshold: scoreThreshold }
      : {}),
    ...(assumeLabel && !labelColumn && !useScore
      ? { assume_label: assumeLabel }
      : {}),
  };
}
