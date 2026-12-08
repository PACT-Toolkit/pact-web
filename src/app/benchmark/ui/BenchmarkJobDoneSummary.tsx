import { type JobResult } from '@/src/app/benchmark/domain/benchmark_job';
import { jobHeadlineStats } from '@/src/app/benchmark/domain/benchmark_job_summary';
import { BenchmarkConfusionTiles } from '@/src/app/benchmark/ui/BenchmarkConfusionTiles';
import { BenchmarkDegradedBadge } from '@/src/app/benchmark/ui/BenchmarkDegradedBadge';
import { BenchmarkRunRowsLink } from '@/src/app/benchmark/ui/BenchmarkRunRowsLink';
import { StatTile } from '@/src/framework/components/stat_tile';

interface BenchmarkJobDoneSummaryProps {
  result: JobResult;
}

export const BenchmarkJobDoneSummary = ({
  result,
}: BenchmarkJobDoneSummaryProps) => (
  <div className="flex flex-col gap-4" data-testid="benchmark-job-done-summary">
    {result.degraded && (
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <BenchmarkDegradedBadge />
        <span>rates are less reliable for this run</span>
      </div>
    )}
    <div
      className="grid grid-cols-2 gap-4 sm:grid-cols-4"
      data-testid="benchmark-job-headline-stats"
    >
      {jobHeadlineStats(result).map((stat) => (
        <StatTile
          key={stat.key}
          label={stat.label}
          value={stat.value}
          testId={`benchmark-job-stat-${stat.key}`}
        />
      ))}
    </div>
    <BenchmarkConfusionTiles counts={result.counts} />
    <BenchmarkRunRowsLink runId={result.run_id} />
  </div>
);
