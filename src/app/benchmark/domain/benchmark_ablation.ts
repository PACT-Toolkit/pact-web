import {
  type getBenchmarkRunAblationResponse,
  type BenchmarkAblationConfigurationBody as AblationConfiguration,
  type BenchmarkWilsonIntervalBody as AblationInterval,
} from '@/src/__codegen__/rest/benchmark';
import { formatDurationMs } from '@/src/framework/format/format_duration_ms';
import { formatPercent } from '@/src/framework/format/format_percent';

export type {
  BenchmarkAblationConfigurationBody as AblationConfiguration,
  BenchmarkAblationUnknownReasonBody as AblationUnknownReason,
  BenchmarkRunAblationResponse as AblationResult,
  BenchmarkWilsonIntervalBody as AblationInterval,
} from '@/src/__codegen__/rest/benchmark';

export const RUN_NOT_ABLATION_CODE = 'run_not_ablation';

export const ABLATION_LATENCY_EXPLANATION =
  'Estimated from per-layer timings of one evidence run, not measured on a gateway running this configuration.';

const CONFIGURATION_LABELS: Readonly<Record<string, string>> = {
  none: 'No defense',
  rules: 'Rules',
  'rules-similarity': 'Rules + similarity',
  classifier: 'Classifier',
  'rules-classifier': 'Rules + classifier',
  'rules-similarity-classifier': 'Rules + similarity + classifier',
  'full-chain': 'Full chain',
};

export const describeAblationConfiguration = (name: string): string =>
  CONFIGURATION_LABELS[name] ?? name;

export type AblationCardState =
  | { kind: 'loading' }
  | { kind: 'hidden' }
  | { kind: 'unavailable' }
  | {
      kind: 'ready';
      configurations: AblationConfiguration[];
      notes: string[];
    };

export const describeAblationState = (
  response: getBenchmarkRunAblationResponse | undefined,
  error: unknown
): AblationCardState => {
  if (response?.status === 200) {
    return {
      kind: 'ready',
      configurations: response.data.configurations ?? [],
      notes: response.data.notes ?? [],
    };
  }
  if (response?.status === 404) return { kind: 'hidden' };
  if (
    response?.status === 409 &&
    response.data.code === RUN_NOT_ABLATION_CODE
  ) {
    return { kind: 'hidden' };
  }
  if (response || error) return { kind: 'unavailable' };

  return { kind: 'loading' };
};

export interface AblationRateView {
  value: string;
  interval: string;
  basis: string;
}

const NOT_AVAILABLE = 'n/a';

export const describeAblationRate = (
  rate: number,
  interval: AblationInterval,
  hits: number,
  known: number,
  noun: 'attacks' | 'benign rows'
): AblationRateView => {
  if (known === 0) {
    return { value: NOT_AVAILABLE, interval: '', basis: `0 ${noun} known` };
  }

  return {
    value: formatPercent(rate, { digits: 1 }),
    interval: `95% CI ${formatPercent(interval.lower, { digits: 1 })} - ${formatPercent(interval.upper, { digits: 1 })}`,
    basis: `${hits} of ${known} ${noun}`,
  };
};

export interface AblationUnknownView {
  total: number;
  reasons: string[];
}

export const describeAblationUnknown = (
  configuration: AblationConfiguration
): AblationUnknownView => ({
  total: configuration.unknown_attacks + configuration.unknown_benign,
  reasons: (configuration.unknown_reasons ?? []).map(
    ({ reason, layers }) =>
      `${reason.replaceAll('_', ' ')}: ${layers} ${layers === 1 ? 'layer' : 'layers'}`
  ),
});

export const formatAblationLatency = (ms: number): string =>
  ms === 0 ? '0 ms' : formatDurationMs(ms);
