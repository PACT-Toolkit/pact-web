export function formatDayTick(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString('en-GB', {
    month: 'short',
    day: 'numeric',
  });
}
