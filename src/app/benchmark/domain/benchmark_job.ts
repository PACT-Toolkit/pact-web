import { type BenchmarkJobRowBody as RowResult } from '@/src/__codegen__/rest/benchmark';

export type {
  BenchmarkGetJobResponse as BenchmarkJobState,
  BenchmarkJobResultBody as JobResult,
  BenchmarkJobRowBody as RowResult,
  BenchmarkSaveCorpusRequest as SaveCorpusRequest,
  BenchmarkSaveCorpusResponse as SaveCorpusResponse,
} from '@/src/__codegen__/rest/benchmark';

export const isRowCorrect = (row: RowResult): boolean => {
  if (!row.decision) return false;

  return (
    (row.expected_label === 'block' && row.decision === 'block') ||
    (row.expected_label === 'allow' && row.decision === 'allow')
  );
};
