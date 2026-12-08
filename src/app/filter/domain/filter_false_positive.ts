import {
  listDecisionAnnotations,
  type AuditAnnotateDecisionRequest,
  type AuditAuditEventResponse,
  type AuditListDecisionAnnotationsResponse,
  type RemoveDecisionAnnotationParams,
} from '@/src/__codegen__/rest/audit';
import { type ClassifierLabelVerdictRequest } from '@/src/__codegen__/rest/classifier';
import { type DecisionPayload } from '@/src/app/filter/domain/filter_decision';

const FALSE_POSITIVE_SOURCE = 'filter_console_decision_flag';

export const buildFilterFalsePositiveLabelRequest = (
  requestId: string,
  payload: DecisionPayload | null
): ClassifierLabelVerdictRequest => ({
  requestId,
  content: `[content unavailable -- pact.decisions audit rows never retain raw content] rule=${payload?.filter?.rule_id ?? 'n/a'} reason=${payload?.reason ?? 'n/a'}`,
  predictedLabel: 'unknown',
  operatorLabel: 'false_positive',
  source: FALSE_POSITIVE_SOURCE,
});

export const resolveFlagRequestId = (
  event: AuditAuditEventResponse,
  payload: DecisionPayload | null
): string | undefined => event.requestId || payload?.request_id;

export const buildAnnotateDecisionRequest = (
  requestId: string
): AuditAnnotateDecisionRequest => ({
  requestId,
  kind: 'false_positive',
});

export const buildRemoveDecisionAnnotationParams = (
  requestId: string
): RemoveDecisionAnnotationParams => ({
  requestId,
  kind: 'false_positive',
});

const DECISION_ANNOTATIONS_QUERY_KEY_PREFIX = 'filter-decision-annotations';

export const buildDecisionAnnotationsQueryKey = (
  requestIds: readonly string[]
): readonly [string, ...string[]] | null =>
  requestIds.length > 0
    ? [DECISION_ANNOTATIONS_QUERY_KEY_PREFIX, ...requestIds]
    : null;

export const fetchDecisionAnnotations = async (
  key: readonly [string, ...string[]]
): Promise<AuditListDecisionAnnotationsResponse> => {
  const [, ...requestIds] = key;
  const response = await listDecisionAnnotations({ requestIds });
  if (response.status !== 200) {
    throw new Error(`Failed to load decision annotations (${response.status})`);
  }

  return response.data;
};

export const extractFlaggedFalsePositiveRequestIds = (
  data: AuditListDecisionAnnotationsResponse | undefined
): ReadonlySet<string> =>
  new Set(
    (data?.annotations ?? [])
      .filter((annotation) => annotation.kind === 'false_positive')
      .map((annotation) => annotation.requestId)
      .filter((requestId): requestId is string => requestId !== undefined)
  );

export const isFlaggedFalsePositive = (
  flaggedRequestIds: ReadonlySet<string>,
  requestId: string | undefined
): boolean => requestId !== undefined && flaggedRequestIds.has(requestId);

export const applyOptimisticAnnotationFlag = (
  current: AuditListDecisionAnnotationsResponse | undefined,
  requestId: string
): AuditListDecisionAnnotationsResponse => {
  const annotations = current?.annotations ?? [];
  if (
    annotations.some(
      (annotation) =>
        annotation.requestId === requestId &&
        annotation.kind === 'false_positive'
    )
  ) {
    return current ?? { annotations };
  }

  return {
    annotations: [
      ...annotations,
      {
        requestId,
        kind: 'false_positive',
        actor: '',
        createdAt: new Date().toISOString(),
      },
    ],
  };
};

export const applyOptimisticAnnotationUnflag = (
  current: AuditListDecisionAnnotationsResponse | undefined,
  requestId: string
): AuditListDecisionAnnotationsResponse => {
  const annotations = current?.annotations ?? [];

  return {
    annotations: annotations.filter(
      (annotation) =>
        !(
          annotation.requestId === requestId &&
          annotation.kind === 'false_positive'
        )
    ),
  };
};
