import { type FilterLoadedPackResponse } from '@/src/__codegen__/rest/filter';

export const engineKindLabel = (engineKind: string): string => {
  switch (engineKind) {
    case 'regex':
      return 'Regex';
    case 'vector':
      return 'Vector';
    case 'literal':
      return 'Literal';
    default:
      return 'Unknown';
  }
};

export const packSourceLabel = (source: string): string => {
  switch (source) {
    case 'built_in':
      return 'Built-in';
    case 'policy_synced':
      return 'Policy-synced';
    default:
      return 'Unknown';
  }
};

export const packSourceBadgeClass = (source: string): string =>
  source === 'policy_synced'
    ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
    : 'bg-muted text-muted-foreground';

export const sortPacksByLoadedAt = (
  packs: FilterLoadedPackResponse[]
): FilterLoadedPackResponse[] =>
  [...packs].sort(
    (a, b) => new Date(b.loadedAt).getTime() - new Date(a.loadedAt).getTime()
  );
