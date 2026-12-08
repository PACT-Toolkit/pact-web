import { type AuditAuditEventResponse } from '@/src/__codegen__/rest/audit';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';
import {
  extractStageRecords,
  type StageRecordBase,
} from '@/src/lib/decisions/extract_stage_records';

export type RedactorSubObject = NonNullable<DecisionPayload['redactor']>;
export type RedactorSpan = NonNullable<RedactorSubObject['spans']>[number];

export const PAGE_SIZE = 25;

export interface RedactorRecord extends StageRecordBase {
  redactor: RedactorSubObject;
  engine?: string;
}

export const extractRedactorRecords = (
  events: AuditAuditEventResponse[]
): RedactorRecord[] =>
  extractStageRecords(
    events,
    (payload) => payload.redactor,
    (redactor, payload) => ({
      redactor,
      engine: payload.engine,
    })
  );
