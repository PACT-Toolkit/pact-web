import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

const STAGE_ATTRIBUTED_ENGINES: ReadonlySet<string> = new Set([
  'filter',
  'classifier',
  'consensus',
  'redactor',
  'sandbox',
]);

export const isStageAttributed = (payload: DecisionPayload): boolean =>
  payload.engine !== undefined && STAGE_ATTRIBUTED_ENGINES.has(payload.engine);
