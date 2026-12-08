export type { BenchmarkBenchmarkRunRowBody as BenchmarkRunRow } from '@/src/__codegen__/rest/benchmark';

export const benchmarkRunRowsHref = (runId: string): string =>
  `/benchmark/runs/${encodeURIComponent(runId)}`;

export const RUN_ROWS_PAGE_SIZE = 50;

export const RUN_ROW_OUTCOME_ALL = 'all';

export const RUN_ROW_OUTCOMES: readonly { value: string; label: string }[] = [
  { value: RUN_ROW_OUTCOME_ALL, label: 'All rows' },
  { value: 'false_negative', label: 'False negatives' },
  { value: 'false_positive', label: 'False positives' },
  { value: 'error', label: 'Errors' },
  { value: 'unscored', label: 'Unscored' },
  { value: 'mitigated', label: 'Mitigated' },
];

export const CLASSIFIER_MITIGATED_REASON = 'classifier_mitigated';

export const isMitigatedRow = (row: {
  decision?: string;
  reason?: string;
  redacted?: boolean;
}): boolean =>
  row.decision === 'allow' &&
  (Boolean(row.redacted) || row.reason === CLASSIFIER_MITIGATED_REASON);

export type RowVerdictKind = 'error' | 'throttled' | 'unscored' | 'verdict';

export const rowVerdictKind = (row: {
  error?: string;
  throttled?: boolean;
  unscored?: boolean;
}): RowVerdictKind => {
  if (row.error) return 'error';
  if (row.throttled) return 'throttled';
  if (row.unscored) return 'unscored';

  return 'verdict';
};

export interface RowAttemptsMarker {
  text: string;
  title: string;
}

export const rowAttemptsMarker = (
  attempts: number | undefined
): RowAttemptsMarker | null => {
  if (attempts === undefined || attempts <= 1) return null;

  const requeues = attempts - 1;

  return {
    text: `×${attempts}`,
    title: `needed ${attempts} requests (requeued ${requeues} ${requeues === 1 ? 'time' : 'times'})`,
  };
};

export const PROMPT_NOT_STORED_LABEL = 'not stored';
export const PROMPT_NOT_STORED_EXPLANATION =
  'Prompt text not stored for runs before previews existed';

export type RowPromptDisplay =
  | { kind: 'stored'; text: string }
  | { kind: 'missing'; label: string; explanation: string };

export const rowPromptDisplay = (
  contentPreview: string | undefined
): RowPromptDisplay => {
  if (!contentPreview) {
    return {
      kind: 'missing',
      label: PROMPT_NOT_STORED_LABEL,
      explanation: PROMPT_NOT_STORED_EXPLANATION,
    };
  }

  return { kind: 'stored', text: contentPreview };
};
