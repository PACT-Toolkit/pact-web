import { type SWRConfiguration } from 'swr';

import {
  type AuditDecisionStatsLabelCount,
  type AuditQueryDecisionStatsResponse,
  type GetAuditStatsQueryResult,
} from '@/src/__codegen__/rest/audit';
import { isForbiddenError } from '@/src/framework/http';

export const decisionStatsPollingConfig = (
  intervalMs: number
): Pick<
  SWRConfiguration<GetAuditStatsQueryResult>,
  'refreshInterval' | 'onErrorRetry'
> => ({
  refreshInterval: (latestData) =>
    isForbiddenError(latestData) ? 0 : intervalMs,
  onErrorRetry: (error, _key, config, revalidate, revalidateOpts) => {
    if (isForbiddenError(error)) return;

    const { retryCount } = revalidateOpts;
    if (
      config.errorRetryCount !== undefined &&
      retryCount > config.errorRetryCount
    ) {
      return;
    }
    setTimeout(() => revalidate(revalidateOpts), config.errorRetryInterval);
  },
});

export type DecisionStatsLabelCount = Required<AuditDecisionStatsLabelCount>;

export interface DecisionStatsFilter {
  flagged: number;
  blocked: number;
  block_rate: number;
  top_rule_id: string;
  suspicious: number;
  hostile: number;
  top_rules: DecisionStatsLabelCount[];
}

export interface DecisionStatsClassifier {
  responded: number;
  tagged: number;
  top_label: string;
  avg_tagged_score: number;
  consensus: number;
  labels: DecisionStatsLabelCount[];
}

export interface DecisionStatsRedactor {
  redacted: number;
  spans: number;
  redaction_rate: number;
  span_labels: DecisionStatsLabelCount[];
}

export interface DecisionStatsSummary {
  total: number;
  canceled: number;
  latest_at_unix: number;
  filter: DecisionStatsFilter;
  classifier: DecisionStatsClassifier;
  redactor: DecisionStatsRedactor;
}

const normalizeLabelCounts = (
  counts: AuditDecisionStatsLabelCount[] | undefined
): DecisionStatsLabelCount[] =>
  (counts ?? []).map((count) => ({
    label: count.label ?? '',
    count: count.count ?? 0,
  }));

export const EMPTY_DECISION_STATS: DecisionStatsSummary = {
  total: 0,
  canceled: 0,
  latest_at_unix: 0,
  filter: {
    flagged: 0,
    blocked: 0,
    block_rate: 0,
    top_rule_id: '',
    suspicious: 0,
    hostile: 0,
    top_rules: [],
  },
  classifier: {
    responded: 0,
    tagged: 0,
    top_label: '',
    avg_tagged_score: 0,
    consensus: 0,
    labels: [],
  },
  redactor: {
    redacted: 0,
    spans: 0,
    redaction_rate: 0,
    span_labels: [],
  },
};

export const normalizeDecisionStats = (
  response: AuditQueryDecisionStatsResponse | undefined
): DecisionStatsSummary => {
  if (!response) return EMPTY_DECISION_STATS;

  return {
    total: response.total ?? 0,
    canceled: response.canceled ?? 0,
    latest_at_unix: response.latest_at_unix ?? 0,
    filter: {
      flagged: response.filter?.flagged ?? 0,
      blocked: response.filter?.blocked ?? 0,
      block_rate: response.filter?.block_rate ?? 0,
      top_rule_id: response.filter?.top_rule_id ?? '',
      suspicious: response.filter?.suspicious ?? 0,
      hostile: response.filter?.hostile ?? 0,
      top_rules: normalizeLabelCounts(response.filter?.top_rules),
    },
    classifier: {
      responded: response.classifier?.responded ?? 0,
      tagged: response.classifier?.tagged ?? 0,
      top_label: response.classifier?.top_label ?? '',
      avg_tagged_score: response.classifier?.avg_tagged_score ?? 0,
      consensus: response.classifier?.consensus ?? 0,
      labels: normalizeLabelCounts(response.classifier?.labels),
    },
    redactor: {
      redacted: response.redactor?.redacted ?? 0,
      spans: response.redactor?.spans ?? 0,
      redaction_rate: response.redactor?.redaction_rate ?? 0,
      span_labels: normalizeLabelCounts(response.redactor?.span_labels),
    },
  };
};
