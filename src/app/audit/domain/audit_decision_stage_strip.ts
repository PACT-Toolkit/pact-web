import {
  PIPELINE_STAGE_ORDER,
  type PipelineStageId,
} from '@/src/framework/decisions/pipeline_stage';
import {
  stageDurationMs,
  type StageTiming,
} from '@/src/framework/decisions/stage_duration';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

const STAGE_PRESENT: Record<
  PipelineStageId,
  (payload: DecisionPayload) => boolean
> = {
  filter: (payload) => payload.filter !== undefined,
  classifier: (payload) => payload.classifier !== undefined,
  sandbox: (payload) => payload.external_refs !== undefined,
  consensus: (payload) => payload.consensus !== undefined,
  redactor: (payload) => payload.redactor !== undefined,
};

const STAGE_TIMING: Record<
  PipelineStageId,
  (payload: DecisionPayload) => StageTiming | undefined
> = {
  filter: (payload) => payload.filter,
  classifier: (payload) => payload.classifier,
  sandbox: (payload) => payload.external_refs,
  consensus: (payload) => payload.consensus,
  redactor: (payload) => payload.redactor,
};

export const derivePipelineStages = (
  payload: DecisionPayload
): { id: PipelineStageId; blocked: boolean; durationMs?: number }[] =>
  PIPELINE_STAGE_ORDER.filter((id) => STAGE_PRESENT[id](payload)).map((id) => {
    const durationMs = stageDurationMs(STAGE_TIMING[id](payload));

    return {
      id,
      blocked: payload.decision === 'block' && payload.engine === id,
      ...(durationMs !== undefined && { durationMs }),
    };
  });
