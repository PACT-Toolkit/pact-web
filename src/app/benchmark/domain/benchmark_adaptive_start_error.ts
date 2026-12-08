import { ADAPTIVE_ALREADY_RUNNING_MESSAGE } from '@/src/app/benchmark/domain/benchmark_adaptive_campaign';
import {
  describeHttpFailure,
  type ServerErrorBody,
} from '@/src/framework/http';

const CONFLICT_STATUS = 409;

export const describeAdaptiveStartError = (
  status: number,
  data: string | ServerErrorBody | undefined
): string =>
  status === CONFLICT_STATUS
    ? ADAPTIVE_ALREADY_RUNNING_MESSAGE
    : describeHttpFailure(status, data);
