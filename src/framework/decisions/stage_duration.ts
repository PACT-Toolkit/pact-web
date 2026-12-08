export type StageTiming = { duration_ms?: number; duration_us?: number };

export const MICROSECONDS_PER_MILLISECOND = 1000;

const usableDuration = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : undefined;

export const stageDurationMs = (
  timing: StageTiming | undefined
): number | undefined => {
  if (timing?.duration_us !== undefined) {
    const us = usableDuration(timing.duration_us);

    return us === undefined ? undefined : us / MICROSECONDS_PER_MILLISECOND;
  }

  return usableDuration(timing?.duration_ms);
};
