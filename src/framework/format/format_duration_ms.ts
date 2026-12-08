export function formatDurationMs(ms: number): string {
  const tenths = Math.round(ms * 10) / 10;

  if (tenths === 0) return '<0.1 ms';

  return tenths < 10 ? `${tenths.toFixed(1)} ms` : `${Math.round(ms)} ms`;
}
