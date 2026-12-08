import { type HubImportSummary } from '@/src/app/benchmark/domain/benchmark_import';
import { StatTile } from '@/src/framework/components/stat_tile';

interface BenchmarkImportSummaryProps {
  summary: HubImportSummary;
}

export const BenchmarkImportSummary = ({
  summary,
}: BenchmarkImportSummaryProps) => (
  <div
    className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    data-testid="benchmark-import-summary"
  >
    <StatTile
      label="Dataset"
      value={summary.slug}
      size="sm"
      testId="benchmark-import-summary-slug"
    />
    <StatTile
      label="Rows read"
      value={summary.rows_read}
      size="sm"
      testId="benchmark-import-summary-rows-read"
    />
    <StatTile
      label="Attack rows"
      value={summary.attack_rows}
      size="sm"
      testId="benchmark-import-summary-attack-rows"
    />
    <StatTile
      label="Benign rows"
      value={summary.benign_rows}
      size="sm"
      testId="benchmark-import-summary-benign-rows"
    />
    <StatTile
      label="Rows skipped"
      value={summary.rows_skipped}
      size="sm"
      testId="benchmark-import-summary-rows-skipped"
    />
    <StatTile
      label="Excluded (trained on)"
      value={summary.rows_excluded_trained_on}
      size="sm"
      testId="benchmark-import-summary-rows-excluded"
    />
    <StatTile
      label="Screened"
      value={summary.screened ? 'Yes' : 'No'}
      size="sm"
      testId="benchmark-import-summary-screened"
    />
    <StatTile
      label="Truncated"
      value={summary.truncated ? 'Yes' : 'No'}
      valueClass={summary.truncated ? 'text-warning' : undefined}
      size="sm"
      testId="benchmark-import-summary-truncated"
    />
  </div>
);
