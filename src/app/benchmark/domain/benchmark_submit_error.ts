import {
  describeHttpFailureLines,
  type ServerErrorBody,
} from '@/src/framework/http';

export function describeBenchmarkSubmitError(
  status: number,
  data: string | ServerErrorBody | undefined
): string {
  return describeHttpFailureLines(status, data);
}
