import Link from 'next/link';

import { benchmarkRunRowsHref } from '@/src/app/benchmark/domain/benchmark_run_rows';

interface BenchmarkRunRowsLinkProps {
  runId: string | undefined;
}

export const BenchmarkRunRowsLink = ({ runId }: BenchmarkRunRowsLinkProps) => {
  if (!runId) return null;

  return (
    <div className="flex justify-end">
      <Link
        href={benchmarkRunRowsHref(runId)}
        className="text-sm font-medium underline-offset-4 hover:underline"
        data-testid="benchmark-run-rows-link"
      >
        View rows
      </Link>
    </div>
  );
};
