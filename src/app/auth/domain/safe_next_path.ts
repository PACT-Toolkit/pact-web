const FALLBACK = '/dashboard';

export const safeNextPath = (raw: string | string[] | undefined): string => {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return FALLBACK;
  if (!value.startsWith('/')) return FALLBACK;
  if (value.startsWith('//') || value.startsWith('/\\')) return FALLBACK;

  return value;
};
