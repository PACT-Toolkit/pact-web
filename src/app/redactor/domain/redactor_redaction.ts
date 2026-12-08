import { type CheckRedactedSpan } from '@/src/__codegen__/rest/check';

const maskToken = (label?: string) => `[REDACTED${label ? `:${label}` : ''}]`;

export const applyRedaction = (
  content: string,
  spans: CheckRedactedSpan[] | undefined
): string => {
  if (!spans || spans.length === 0) return content;

  const sorted = [...spans]
    .filter(
      (span) =>
        Number.isFinite(span.start) &&
        Number.isFinite(span.end) &&
        span.end > span.start
    )
    .sort((a, b) => a.start - b.start);

  let result = '';
  let cursor = 0;
  for (const span of sorted) {
    if (span.start < cursor) continue;

    const start = Math.min(span.start, content.length);
    const end = Math.min(span.end, content.length);
    result += content.slice(cursor, start);
    result += maskToken(span.label);
    cursor = end;
  }
  result += content.slice(cursor);

  return result;
};
