import { useMemo } from 'react';

import {
  type AuditAuditEventResponse,
  useGetAuditEvents,
  useGetAuditStats,
} from '@/src/__codegen__/rest/audit';
import { BENIGN_LABELS } from '@/src/__codegen__/schema/pact-decisions';
import {
  type DecisionStatsClassifier,
  type DecisionStatsFilter,
  type DecisionStatsLabelCount,
  type DecisionStatsRedactor,
  type DecisionStatsSummary,
  decisionStatsPollingConfig,
  normalizeDecisionStats,
} from '@/src/app/audit/domain/audit_decision_stats_access';
import { isForbiddenError, isNonForbiddenFailure } from '@/src/framework/http';
import {
  type DecisionPayload,
  parseDecisionPayload,
} from '@/src/lib/decisions/decision_payload';

const DECISIONS_WINDOW = 200;

export const LIVE_REFRESH_MS = 10_000;

export const STATS_REFRESH_MS = 30_000;

export const BENIGN_CLASSIFIER_LABELS = new Set(
  BENIGN_LABELS.map((label) => label.toLowerCase())
);

export type PipelineStats = DecisionStatsSummary;
export type FilterStats = DecisionStatsFilter;
export type ClassifierStats = DecisionStatsClassifier;
export type RedactorStats = DecisionStatsRedactor;
export type LabelCount = DecisionStatsLabelCount;

export interface DecisionRecord {
  event: AuditAuditEventResponse;
  dp: DecisionPayload;
}

export type DecisionSeverity = 'blocked' | 'canceled' | 'flagged' | 'clean';

const isFilterFlagged = (dp: DecisionPayload): boolean => {
  const v = dp.filter?.verdict?.toLowerCase();

  return v === 'suspicious' || v === 'hostile';
};

const isBenignLabel = (label: string): boolean =>
  label === '' || BENIGN_CLASSIFIER_LABELS.has(label.toLowerCase());

const isClassifierTagged = (dp: DecisionPayload): boolean =>
  Boolean(dp.classifier?.label) && !isBenignLabel(dp.classifier?.label ?? '');

const isRedacted = (dp: DecisionPayload): boolean =>
  dp.redactor?.verdict === 'redacted' || (dp.redactor?.spans?.length ?? 0) > 0;

export const decisionSeverity = (dp: DecisionPayload): DecisionSeverity => {
  if (dp.decision === 'block') return 'blocked';
  if (dp.decision === 'canceled') return 'canceled';
  if (isFilterFlagged(dp) || isClassifierTagged(dp) || isRedacted(dp)) {
    return 'flagged';
  }

  return 'clean';
};

export const parseDecisions = (
  events: AuditAuditEventResponse[]
): DecisionRecord[] => {
  const records: DecisionRecord[] = [];
  for (const event of events) {
    const dp = parseDecisionPayload(event.payloadJson ?? '');
    if (dp) records.push({ event, dp });
  }

  return records;
};

export const useDashboardPipelineStats = (live: boolean) => {
  const eventsParams = useMemo(
    () => ({ topic: 'pact.decisions', limit: DECISIONS_WINDOW }),
    []
  );

  const eventsQuery = useGetAuditEvents(eventsParams, {
    swr: {
      refreshInterval: live ? LIVE_REFRESH_MS : 0,
      revalidateOnFocus: false,
      keepPreviousData: true,
    },
  });

  const statsQuery = useGetAuditStats(undefined, {
    swr: {
      ...decisionStatsPollingConfig(STATS_REFRESH_MS),
      revalidateOnFocus: false,
      keepPreviousData: true,
    },
  });

  const records = useMemo(
    () =>
      eventsQuery.data?.status === 200
        ? parseDecisions(eventsQuery.data.data.events ?? [])
        : [],
    [eventsQuery.data]
  );

  const stats = useMemo(
    () =>
      normalizeDecisionStats(
        statsQuery.data?.status === 200 ? statsQuery.data.data : undefined
      ),
    [statsQuery.data]
  );

  const statsForbidden = isForbiddenError(statsQuery.data);

  const statsFailed = isNonForbiddenFailure(statsQuery.data);

  const mutate = () => {
    void eventsQuery.mutate();
    void statsQuery.mutate();
  };

  return {
    stats,
    records,
    streamError: Boolean(eventsQuery.error),
    statsError: Boolean(statsQuery.error) || statsFailed,
    statsForbidden,
    isLoading: eventsQuery.isLoading || statsQuery.isLoading,
    isValidating: eventsQuery.isValidating || statsQuery.isValidating,
    mutate,
  };
};
