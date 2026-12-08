import { describe, expect, it } from 'vitest';

import { handlers } from '@/mocks/handlers';

describe('MSW handler URL patterns', () => {
  it('every http handler uses a glob pattern, not a leading-slash relative path', () => {
    const violations = handlers.reduce<string[]>((acc, handler) => {
      const { info } = handler as {
        info?: { method?: string; path?: unknown };
      };

      if (!info?.path || typeof info.path !== 'string') return acc;

      if (info.path.startsWith('/')) {
        return [
          ...acc,
          `${info.method ?? 'HTTP'} ${info.path} - should use '*/...' glob`,
        ];
      }

      return acc;
    }, []);

    expect(violations).toEqual([]);
  });
});
