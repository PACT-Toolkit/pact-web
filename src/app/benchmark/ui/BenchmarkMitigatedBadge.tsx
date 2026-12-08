interface BenchmarkMitigatedBadgeProps {
  redacted: boolean;
}

export const BenchmarkMitigatedBadge = ({
  redacted,
}: BenchmarkMitigatedBadgeProps) => (
  <span
    data-testid="benchmark-row-mitigated-badge"
    title={redacted ? 'content redacted' : 'classifier mitigation'}
    className="rounded-sm bg-warning/15 px-1.5 py-0.5 font-mono text-xs text-warning"
  >
    mitigated
  </span>
);
