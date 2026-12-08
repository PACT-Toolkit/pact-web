import {
  type BenchmarkCorpusLibrarySummaryResponse as BenchmarkCorpusLibrary,
  type BenchmarkCorpusDatasetSummaryBody as BenchmarkCorpusDataset,
} from '@/src/__codegen__/rest/benchmark';

export type { BenchmarkCorpusLibrary, BenchmarkCorpusDataset };

export function formatCorpusRowCount(rows: number): string {
  return rows.toLocaleString('en-US');
}

export type BenchmarkCorpusDatasetRole = 'training' | 'evaluation' | 'unknown';

export function benchmarkCorpusDatasetRole(
  dataset: Pick<BenchmarkCorpusDataset, 'role'>
): BenchmarkCorpusDatasetRole {
  switch (dataset.role) {
    case 'training':
      return 'training';
    case 'evaluation':
      return 'evaluation';
    default:
      return 'unknown';
  }
}

export function countEvaluationOnlyDatasets(
  datasets: readonly Pick<BenchmarkCorpusDataset, 'role'>[]
): number {
  return datasets.filter(
    (dataset) => benchmarkCorpusDatasetRole(dataset) === 'evaluation'
  ).length;
}
