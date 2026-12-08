import { type AuditAuditEventResponse } from '@/src/__codegen__/rest/audit';
import {
  type DecisionPayload,
  parseDecisionPayload,
} from '@/src/lib/decisions/decision_payload';

export type StageRecordBase = {
  id: string;
  createdAt: string;
  requestId?: string;
  latencyMs?: number;
  rawPayload: string;
};

export const extractStageRecords = <TSubObject, TExtra>(
  events: AuditAuditEventResponse[],
  pick: (payload: DecisionPayload) => TSubObject | undefined,
  project: (subObject: TSubObject, payload: DecisionPayload) => TExtra
): (StageRecordBase & TExtra)[] => {
  const records: (StageRecordBase & TExtra)[] = [];

  for (const event of events) {
    const payloadJson = event.payloadJson ?? '';
    const payload = parseDecisionPayload(payloadJson);
    if (!payload) continue;
    const subObject = pick(payload);
    if (!subObject) continue;

    records.push({
      id: event.id ?? '',
      createdAt: event.createdAt ?? '',
      requestId: event.requestId,
      latencyMs: payload.latency_ms,
      rawPayload: payloadJson,
      ...project(subObject, payload),
    });
  }

  return records;
};
