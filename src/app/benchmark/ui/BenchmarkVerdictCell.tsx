import {
  isMitigatedRow,
  rowVerdictKind,
} from '@/src/app/benchmark/domain/benchmark_run_rows';
import { BenchmarkMitigatedBadge } from '@/src/app/benchmark/ui/BenchmarkMitigatedBadge';
import { BenchmarkRowAttempts } from '@/src/app/benchmark/ui/BenchmarkRowAttempts';
import { BenchmarkVerdictChip } from '@/src/app/benchmark/ui/BenchmarkVerdictChip';

interface BenchmarkVerdictCellProps {
  row: {
    decision?: string;
    error?: string;
    throttled?: boolean;
    unscored?: boolean;
    reason?: string;
    redacted?: boolean;
    attempts?: number;
  };
}

const verdictCellBody = (row: BenchmarkVerdictCellProps['row']) => {
  switch (rowVerdictKind(row)) {
    case 'error':
      return <span className="text-xs text-destructive">error</span>;
    case 'throttled':
      return (
        <span
          className="text-xs text-muted-foreground"
          title="The gateway throttled this request; it was not scored."
        >
          throttled
        </span>
      );
    case 'unscored':
      return (
        <span
          className="text-xs text-muted-foreground"
          title="The classifier gave no verdict; the gateway allowed the request by default."
        >
          unscored
        </span>
      );
    case 'verdict':
      return (
        <>
          <BenchmarkVerdictChip text={row.decision || '-'} />
          {isMitigatedRow(row) && (
            <BenchmarkMitigatedBadge redacted={Boolean(row.redacted)} />
          )}
        </>
      );
  }
};

export const BenchmarkVerdictCell = ({ row }: BenchmarkVerdictCellProps) => (
  <span className="inline-flex items-center gap-1.5">
    {verdictCellBody(row)}
    <BenchmarkRowAttempts attempts={row.attempts} />
  </span>
);
