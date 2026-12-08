export function roundToOneDecimalPercent(fraction: number): number {
  return Math.round(fraction * 1000) / 10;
}
