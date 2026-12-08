import { describe, expect, it } from 'vitest';

import { buildLabel } from '@/src/framework/format/build_label';

describe('buildLabel', () => {
  it('appends the gateway version when it is set', () => {
    expect(buildLabel('deberta', 'v1.2.3')).toBe('deberta · v1.2.3');
  });

  it('omits the gateway version when it is the literal string "unknown"', () => {
    expect(buildLabel('deberta', 'unknown')).toBe('deberta');
  });

  it('omits the gateway version case-insensitively', () => {
    expect(buildLabel('deberta', 'Unknown')).toBe('deberta');
  });

  it('omits the gateway version when it is an empty string', () => {
    expect(buildLabel('deberta', '')).toBe('deberta');
  });
});
