export type ServerErrorBody = {
  code?: string;
  error?: string;
};

const MAX_MESSAGE_LENGTH = 200;

const MARKUP_PATTERN = /<\s*[!/a-z]/i;

const displayableText = (text: string): string | undefined => {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_MESSAGE_LENGTH) return undefined;
  if (/[\r\n]/.test(trimmed) || MARKUP_PATTERN.test(trimmed)) return undefined;

  return trimmed;
};

const MAX_MESSAGE_LINES = 10;

const displayableLines = (text: string): string | undefined => {
  if (MARKUP_PATTERN.test(text)) return undefined;

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return undefined;
  if (lines.some((line) => line.length > MAX_MESSAGE_LENGTH)) return undefined;
  if (lines.length <= MAX_MESSAGE_LINES) return lines.join('\n');

  const hidden = lines.length - MAX_MESSAGE_LINES;

  return [...lines.slice(0, MAX_MESSAGE_LINES), `and ${hidden} more`].join(
    '\n'
  );
};

export const extractServerErrorMessage = (
  body: string | ServerErrorBody | undefined
): string | undefined => {
  if (body === undefined) return undefined;
  if (typeof body === 'string') return displayableText(body);

  const { error, code } = body;

  return (
    (typeof error === 'string' ? displayableText(error) : undefined) ??
    (typeof code === 'string' ? displayableText(code) : undefined)
  );
};

export const describeHttpFailure = (
  status: number,
  body: string | ServerErrorBody | undefined
): string =>
  extractServerErrorMessage(body) ??
  `The gateway returned an error (HTTP ${status}).`;

export const extractServerErrorLines = (
  body: string | ServerErrorBody | undefined
): string | undefined => {
  if (body === undefined) return undefined;
  if (typeof body === 'string') return displayableLines(body);

  const { error, code } = body;

  return (
    (typeof error === 'string' ? displayableLines(error) : undefined) ??
    (typeof code === 'string' ? displayableLines(code) : undefined)
  );
};

export const describeHttpFailureLines = (
  status: number,
  body: string | ServerErrorBody | undefined
): string =>
  extractServerErrorLines(body) ??
  `The gateway returned an error (HTTP ${status}).`;
