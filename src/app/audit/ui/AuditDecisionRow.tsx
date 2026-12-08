import { Shield } from 'lucide-react';

import { type AuditAuditEventResponse } from '@/src/__codegen__/rest/audit';
import { derivePipelineStages } from '@/src/app/audit/domain/audit_decision_stage_strip';
import { prettyPayload } from '@/src/app/audit/domain/audit_event_variant';
import { AuditDecisionInsights } from '@/src/app/audit/ui/AuditDecisionInsights';
import { AuditRowShell } from '@/src/app/audit/ui/AuditRowShell';
import { DecisionBadge } from '@/src/framework/decisions/decision_badge';
import { StageStrip } from '@/src/framework/decisions/stage_strip';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';
import {
  TRAFFIC_BUCKET_LABELS,
  decisionTrafficBucket,
} from '@/src/lib/decisions/traffic_source';

const trafficBadgeText = (payload: DecisionPayload): string => {
  const bucket = decisionTrafficBucket(payload);

  return bucket === 'other'
    ? (payload.traffic_source ?? '')
    : TRAFFIC_BUCKET_LABELS[bucket];
};

export const AuditDecisionRow = ({
  event,
  payload,
}: {
  event: AuditAuditEventResponse;
  payload: DecisionPayload;
}) => (
  <AuditRowShell
    topic={event.topic ?? ''}
    createdAt={event.createdAt ?? ''}
    requestId={event.requestId}
    rawPayload={prettyPayload(event.payloadJson ?? '')}
    detail={<AuditDecisionInsights dp={payload} />}
    badges={
      <>
        {payload.decision && (
          <DecisionBadge
            decision={payload.decision}
            uppercase
            className="font-semibold"
          />
        )}
        {payload.decision === 'block' && payload.engine && (
          <>
            <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
              blocked by {payload.engine}
            </span>
            <StageStrip
              stages={derivePipelineStages(payload)}
              testId="audit-decision-stage-strip"
            />
          </>
        )}
        {payload.reason && (
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {payload.reason}
          </code>
        )}
        {payload.classifier?.label && (
          <code className="rounded bg-blue-500/10 px-1.5 py-0.5 text-xs text-blue-600 dark:text-blue-400">
            {payload.classifier.label}
          </code>
        )}
        {payload.traffic_source && (
          <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
            {trafficBadgeText(payload)}
          </span>
        )}
        {payload.policy?.verdict && (
          <Shield
            className="h-3.5 w-3.5 text-muted-foreground"
            aria-label={`policy: ${payload.policy.verdict}`}
          />
        )}
        {!payload.decision && (
          <span className="font-medium">
            {event.eventId || '(no event id)'}
          </span>
        )}
      </>
    }
  />
);
