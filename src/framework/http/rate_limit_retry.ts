export const RATE_LIMITED_STATUS = 429;

export const RATE_LIMIT_MAX_DELAY_MS = 30_000;

const DEFAULT_MAX_RETRIES = 8;
const DEFAULT_BASE_DELAY_MS = 500;
const DELTA_SECONDS_PATTERN = /^\d+$/;
const HTTP_DATE_PATTERN = /^[A-Za-z]/;

export const parseRetryAfterMs = (
  value: string | null | undefined,
  nowMs: number = Date.now()
): number | undefined => {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  if (DELTA_SECONDS_PATTERN.test(trimmed)) {
    return Math.min(Number(trimmed) * 1000, RATE_LIMIT_MAX_DELAY_MS);
  }

  if (!HTTP_DATE_PATTERN.test(trimmed)) return undefined;

  const dateMs = Date.parse(trimmed);
  if (Number.isNaN(dateMs)) return undefined;

  return Math.min(Math.max(dateMs - nowMs, 0), RATE_LIMIT_MAX_DELAY_MS);
};

export const rateLimitDelayMs = ({
  attempt,
  retryAfter,
  baseDelayMs,
  nowMs,
}: {
  attempt: number;
  retryAfter?: string | null;
  baseDelayMs: number;
  nowMs?: number;
}): number =>
  parseRetryAfterMs(retryAfter, nowMs) ??
  Math.min(baseDelayMs * 2 ** Math.max(attempt, 0), RATE_LIMIT_MAX_DELAY_MS);

export type RateLimitedError = { status: number; retryAfter?: string | null };

const isRateLimitedError = (error: unknown): error is RateLimitedError =>
  typeof error === 'object' &&
  error !== null &&
  (error as { status?: unknown }).status === RATE_LIMITED_STATUS;

const sleepMs = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const retryOnRateLimit = async <T>(
  operation: () => Promise<T>,
  {
    maxRetries = DEFAULT_MAX_RETRIES,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    sleep = sleepMs,
  }: {
    maxRetries?: number;
    baseDelayMs?: number;
    sleep?: (ms: number) => Promise<void>;
  } = {}
): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (!isRateLimitedError(error) || attempt >= maxRetries) throw error;

      await sleep(
        rateLimitDelayMs({
          attempt,
          retryAfter: error.retryAfter,
          baseDelayMs,
        })
      );
    }
  }
};
