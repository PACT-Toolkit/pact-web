import { formatDurationMs } from '@/src/framework/format/format_duration_ms';

const ABSENT = '-';

export const formatClassifierScore = (
  score: number | null | undefined
): string =>
  typeof score === 'number' && Number.isFinite(score)
    ? score.toFixed(3)
    : ABSENT;

export const textOrDash = (text: string | null | undefined): string =>
  text ? text : ABSENT;

export const formatAttemptLatency = (latencyMs: number): string =>
  formatDurationMs(latencyMs);
