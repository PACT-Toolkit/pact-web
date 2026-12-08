const DEFAULT_ABBREVIATED_LENGTH = 8;

const HEX_DIGEST_PATTERN = /^[0-9a-f]+$/i;

export function abbreviateHash(
  value: string,
  length: number = DEFAULT_ABBREVIATED_LENGTH
): string {
  if (value.length <= length || !HEX_DIGEST_PATTERN.test(value)) return value;

  return value.slice(0, length);
}
