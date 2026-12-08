const FORBIDDEN_STATUS = 403;

export const isForbiddenError = (value: unknown): boolean => {
  if (!value || typeof value !== 'object') return false;

  const status = (value as { status?: unknown }).status;
  if (status === FORBIDDEN_STATUS) return true;

  const response = (value as { response?: { status?: unknown } }).response;

  return response?.status === FORBIDDEN_STATUS;
};

export const isNonForbiddenFailure = (value: unknown): boolean => {
  if (!value || typeof value !== 'object') return false;

  const status = (value as { status?: unknown }).status;
  if (typeof status !== 'number') return false;

  const ok = status >= 200 && status < 300;

  return !ok && status !== FORBIDDEN_STATUS;
};
