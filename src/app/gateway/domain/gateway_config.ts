import { type ConfigConfigResponse } from '@/src/__codegen__/rest/config';
import { formatPercent } from '@/src/framework/format/format_percent';

export type GatewayConfig = ConfigConfigResponse;

export type EnforceMode = 'shadow' | 'enforce';

export const isEnforcing = (mode?: string): boolean => mode === 'enforce';

export const enforceModeLabel = (mode?: string): string => {
  if (mode === 'enforce') return 'Enforce';
  if (mode === 'shadow') return 'Shadow';

  return mode ?? 'Unknown';
};

export const consensusThresholdLabel = (threshold?: number): string =>
  formatPercent(threshold);

export const sandboxIsolationLabel = (isolation?: string): string => {
  if (isolation === 'namespace') return 'Namespace (user+mount, /proc masked)';
  if (isolation === 'none') return 'None (plain process)';

  return isolation ?? 'Unknown';
};

export const spotlightFormatLabel = (format?: string): string => {
  if (format === 'delim') return 'Delimiter markers';
  if (format === 'xml') return 'XML tags';
  if (format === 'json') return 'JSON envelope';

  return format ?? 'Unknown';
};

export const requestTimeoutLabel = (seconds?: number): string =>
  typeof seconds === 'number' ? `${seconds}s` : '--';
