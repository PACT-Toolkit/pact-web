export const CausalSpanList = ({
  spans,
  testId,
  attributed = true,
}: {
  spans: { start?: number; end?: number }[];
  testId?: string;
  attributed?: boolean;
}) => {
  if (spans.length === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 text-xs"
      data-testid={testId}
    >
      <span className="text-muted-foreground">Causal spans</span>
      {!attributed && (
        <span className="italic text-muted-foreground">
          not attributed to a stage
        </span>
      )}
      {spans.map((s, i) => (
        <code
          key={`${s.start}-${s.end}-${i}`}
          className="rounded bg-muted px-1.5 py-0.5"
        >
          chars {s.start}-{s.end}
        </code>
      ))}
    </div>
  );
};
