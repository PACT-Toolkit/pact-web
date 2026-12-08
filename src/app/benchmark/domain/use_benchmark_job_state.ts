import { useState } from 'react';

import {
  useGetBenchmarkJob,
  type getBenchmarkJobResponse,
} from '@/src/__codegen__/rest/benchmark';
import { type BenchmarkJobState } from '@/src/app/benchmark/domain/benchmark_job';
import {
  describeBenchmarkJobPoll,
  nextBenchmarkJobPollDelayMs,
  nextRateLimitRetryCount,
  type BenchmarkJobPollDescription,
} from '@/src/app/benchmark/domain/benchmark_job_poll';

interface RateLimitStreak {
  jobId: string | null;
  retries: number;
}

interface Retained {
  jobId: string | null;
  data: getBenchmarkJobResponse | undefined;
  state: BenchmarkJobState | undefined;
}

export function useBenchmarkJobState(jobId: string | null) {
  const [streak, setStreak] = useState<RateLimitStreak>({
    jobId,
    retries: 0,
  });
  const { data, isLoading } = useGetBenchmarkJob(jobId ?? '', undefined, {
    swr: {
      enabled: jobId !== null,
      refreshInterval: nextBenchmarkJobPollDelayMs,
      revalidateOnFocus: false,
      onSuccess: (latest) =>
        setStreak((prev) => ({
          jobId,
          retries: nextRateLimitRetryCount(
            prev.jobId === jobId ? prev.retries : 0,
            latest
          ),
        })),
    },
  });

  const [retained, setRetained] = useState<Retained>({
    jobId,
    data: undefined,
    state: undefined,
  });

  if (retained.jobId !== jobId) {
    setRetained({
      jobId,
      data,
      state: data?.status === 200 ? data.data : undefined,
    });
  } else if (retained.data !== data) {
    setRetained({
      jobId,
      data,
      state: data?.status === 200 ? data.data : retained.state,
    });
  }

  const jobState = retained.jobId === jobId ? retained.state : undefined;
  const poll: BenchmarkJobPollDescription = describeBenchmarkJobPoll(data);

  const rateLimitRetries = streak.jobId === jobId ? streak.retries : 0;

  return { data, isLoading, jobState, poll, rateLimitRetries };
}
