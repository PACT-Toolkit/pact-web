export const INPUT_TOO_LARGE_REASON = 'input_too_large';

export interface InputTooLarge {
  inputBytes: number;
  maxInputBytes?: number;
  message: string;
}

const formatBytes = (bytes: number): string =>
  `${bytes.toLocaleString('en-US')} bytes`;

export const describeInputTooLarge = (
  response: { status: number; data: unknown },
  submittedContent: string
): InputTooLarge | undefined => {
  if (response.status !== 413) return undefined;

  const { data } = response;
  const rawLimit =
    typeof data === 'object' && data !== null
      ? (data as { max_input_bytes?: unknown }).max_input_bytes
      : undefined;
  const maxInputBytes =
    typeof rawLimit === 'number' && Number.isFinite(rawLimit) && rawLimit > 0
      ? rawLimit
      : undefined;
  const inputBytes = new TextEncoder().encode(submittedContent).length;
  const size = `Input too large: ${formatBytes(inputBytes)}`;

  return {
    inputBytes,
    maxInputBytes,
    message:
      maxInputBytes === undefined
        ? size
        : `${size}, limit ${formatBytes(maxInputBytes)}`,
  };
};
