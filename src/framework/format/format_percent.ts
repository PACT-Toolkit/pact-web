export interface FormatPercentOptions {
  digits?: number;
}

const PERCENT_PLACEHOLDER = 'n/a';

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export function formatPercent(
  ratio: number | null | undefined,
  options: FormatPercentOptions = {}
): string {
  if (!isFiniteNumber(ratio)) return PERCENT_PLACEHOLDER;

  const digits = options.digits ?? 0;
  const rounded = (ratio * 100).toFixed(digits);
  const normalized = Number(rounded) === 0 ? rounded.replace('-', '') : rounded;

  return `${normalized}%`;
}

export function formatPercentValue(
  percent: number | null | undefined,
  options: FormatPercentOptions = {}
): string {
  if (!isFiniteNumber(percent)) return PERCENT_PLACEHOLDER;

  return formatPercent(percent / 100, options);
}
