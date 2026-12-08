import { type getBenchmarkJobResponse } from '@/src/__codegen__/rest/benchmark';
import { RATE_LIMITED_STATUS, rateLimitDelayMs } from '@/src/framework/http';

export type BenchmarkJobPollDescription =
  | { kind: 'polling' }
  | { kind: 'waiting'; httpStatus: number }
  | { kind: 'not_found' }
  | { kind: 'done' }
  | { kind: 'failed' };

export const describeBenchmarkJobPoll = (
  latest: getBenchmarkJobResponse | undefined
): BenchmarkJobPollDescription => {
  if (!latest) return { kind: 'polling' };

  if (latest.status === 200) {
    const jobStatus = latest.data.status;
    if (jobStatus === 'done') return { kind: 'done' };
    if (jobStatus === 'error') return { kind: 'failed' };

    return { kind: 'polling' };
  }

  if (latest.status === 404) return { kind: 'not_found' };

  return { kind: 'waiting', httpStatus: latest.status };
};

export const nextRateLimitRetryCount = (
  current: number,
  latest: getBenchmarkJobResponse | undefined
): number => {
  const poll = describeBenchmarkJobPoll(latest);

  return poll.kind === 'waiting' && poll.httpStatus === RATE_LIMITED_STATUS
    ? current + 1
    : 0;
};

const JOB_POLL_INTERVAL_MS = 2000;
const JOB_POLL_RATE_LIMIT_BASE_MS = 5000;

export const nextBenchmarkJobPollDelayMs = (
  latest: getBenchmarkJobResponse | undefined
): number => {
  const description = describeBenchmarkJobPoll(latest);

  switch (description.kind) {
    case 'polling':
      return JOB_POLL_INTERVAL_MS;
    case 'waiting':
      if (description.httpStatus !== RATE_LIMITED_STATUS) {
        return JOB_POLL_INTERVAL_MS;
      }

      return Math.max(
        JOB_POLL_INTERVAL_MS,
        rateLimitDelayMs({
          attempt: 0,
          retryAfter: latest?.headers?.get('retry-after'),
          baseDelayMs: JOB_POLL_RATE_LIMIT_BASE_MS,
        })
      );
    case 'not_found':
    case 'done':
    case 'failed':
      return 0;
  }
};
