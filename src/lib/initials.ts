export const computeInitials = (
  displayName: string | undefined,
  userId: string | undefined
): string => {
  const fromName = initialsFromName(displayName);
  if (fromName) return fromName;

  const fromId = initialsFromId(userId);
  if (fromId) return fromId;

  return '?';
};

const initialsFromName = (name: string | undefined): string | null => {
  if (!name) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;

  const tokens = trimmed.split(/\s+/);
  if (tokens.length >= 2) {
    return normalize(tokens[0][0] + tokens[1][0]);
  }

  return normalize(trimmed.slice(0, 2));
};

const initialsFromId = (id: string | undefined): string | null => {
  if (!id) return null;
  const compact = id.replace(/-/g, '');
  if (!compact) return null;

  return compact.slice(0, 2).toUpperCase();
};

const normalize = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toUpperCase();
