import { type AuditAuditEventResponse } from '@/src/__codegen__/rest/audit';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';
import {
  extractStageRecords,
  type StageRecordBase,
} from '@/src/lib/decisions/extract_stage_records';

export type ClassifierSubObject = NonNullable<DecisionPayload['classifier']>;

export const PAGE_SIZE = 25;

export interface ClassifierRecord extends StageRecordBase {
  classifier: ClassifierSubObject;
  decision?: string;
  consensusArbitrated: boolean;
}

export const extractClassifierRecords = (
  events: AuditAuditEventResponse[]
): ClassifierRecord[] =>
  extractStageRecords(
    events,
    (payload) => payload.classifier,
    (classifier, payload) => ({
      classifier,
      decision: payload.decision,
      consensusArbitrated: Boolean(payload.consensus),
    })
  );
