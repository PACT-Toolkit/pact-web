import {
  type CheckCheckResponse,
  type CheckRedactorInfo,
} from '@/src/__codegen__/rest/check';

export type RedactorTestOutcome =
  | {
      kind: 'ran';
      redactor: CheckRedactorInfo;
      blocked: boolean;
      reason?: string;
    }
  | {
      kind: 'not_run';
      decision: CheckCheckResponse['decision'];
      reason?: string;
    };

export const classifyRedactorTestOutcome = (
  data: CheckCheckResponse
): RedactorTestOutcome => {
  if (data.redactor) {
    return {
      kind: 'ran',
      redactor: data.redactor,
      blocked: data.decision === 'block',
      reason: data.reason,
    };
  }

  return { kind: 'not_run', decision: data.decision, reason: data.reason };
};
