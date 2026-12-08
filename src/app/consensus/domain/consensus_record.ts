import { type AuditAuditEventResponse } from '@/src/__codegen__/rest/audit';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';
import {
  extractStageRecords,
  type StageRecordBase,
} from '@/src/lib/decisions/extract_stage_records';

export type ConsensusSubObject = NonNullable<DecisionPayload['consensus']>;
export type ConsensusVote = NonNullable<ConsensusSubObject['votes']>[number];

export const PAGE_SIZE = 25;

export interface ConsensusRecord extends StageRecordBase {
  consensus: ConsensusSubObject;
  classifierEngine?: string;
}

export const extractConsensusRecords = (
  events: AuditAuditEventResponse[]
): ConsensusRecord[] =>
  extractStageRecords(
    events,
    (payload) => payload.consensus,
    (consensus, payload) => ({
      consensus,
      classifierEngine: payload.classifier?.engine,
    })
  );
