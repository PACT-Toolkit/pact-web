import {
  type CheckCheckResponse,
  CheckCheckResponseDecision,
} from '@/src/__codegen__/rest/check';

export const CLASSIFIER_SATURATED_REASON = 'classifier_saturated';

export const checkResponseFromSaturation = (
  response: { status: number; data: unknown },
  latencyMs: number
): CheckCheckResponse | undefined => {
  const { data } = response;
  if (
    response.status !== 429 ||
    typeof data !== 'object' ||
    data === null ||
    (data as { code?: unknown }).code !== CLASSIFIER_SATURATED_REASON
  ) {
    return undefined;
  }

  return {
    request_id: '',
    decision: CheckCheckResponseDecision.block,
    reason: CLASSIFIER_SATURATED_REASON,
    latency_ms: latencyMs,
  };
};
