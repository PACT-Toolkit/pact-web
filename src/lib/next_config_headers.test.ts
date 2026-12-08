import { describe, expect, it } from 'vitest';

import nextConfig from '../../next.config';

describe('next.config headers()', () => {
  it('allows this app itself to call navigator.credentials.get()', async () => {
    const headerGroups = await nextConfig.headers?.();
    const rootGroup = headerGroups?.find((g) => g.source === '/:path*');
    const policy = rootGroup?.headers.find(
      (h) => h.key === 'Permissions-Policy'
    );

    expect(policy?.value).toContain('publickey-credentials-get=(self)');
    expect(policy?.value).not.toContain('publickey-credentials-get=()');
  });
});
