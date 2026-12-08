import {
  benchmarkCorpusDatasetRole,
  type BenchmarkCorpusDataset,
  type BenchmarkCorpusDatasetRole,
} from '@/src/app/benchmark/domain/benchmark_corpus_library';

export interface CorpusCompositionRow {
  source_dataset: string;
  category: string;
  license: string;
  role: BenchmarkCorpusDatasetRole;
  total_rows: number;
  block_rows: number;
  allow_rows: number;
  blockPercent: number;
  allowPercent: number;
}

function roundToOneDecimalPercent(fraction: number): number {
  return Math.round(fraction * 1000) / 10;
}

interface CorpusCompositionSeriesEntry {
  label: string;
  color: string;
}

export const CORPUS_COMPOSITION_SERIES: Record<
  'block' | 'allow',
  CorpusCompositionSeriesEntry
> = {
  block: { label: 'Block', color: 'var(--chart-2)' },
  allow: { label: 'Allow', color: 'var(--chart-1)' },
};

export function corpusComposition(
  datasets: readonly BenchmarkCorpusDataset[]
): CorpusCompositionRow[] {
  return datasets.map((dataset) => {
    const splitTotal = dataset.block_rows + dataset.allow_rows;
    const blockPercent =
      splitTotal === 0
        ? 0
        : roundToOneDecimalPercent(dataset.block_rows / splitTotal);
    const allowPercent = splitTotal === 0 ? 0 : 100 - blockPercent;

    return {
      source_dataset: dataset.source_dataset,
      category: dataset.category,
      license: dataset.license,
      role: benchmarkCorpusDatasetRole(dataset),
      total_rows: dataset.total_rows,
      block_rows: dataset.block_rows,
      allow_rows: dataset.allow_rows,
      blockPercent,
      allowPercent,
    };
  });
}
