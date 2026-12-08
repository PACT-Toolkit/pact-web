import { type InputTooLarge } from '@/src/framework/decisions/input_too_large';

export const checkRequestFailed = (
  error: unknown,
  data: { status: number } | undefined,
  inputTooLarge?: InputTooLarge
): boolean =>
  !inputTooLarge &&
  (Boolean(error) || (data !== undefined && data.status !== 200));
