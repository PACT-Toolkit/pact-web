// @vitest-environment node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const TRACKER_ID = new RegExp('PACT' + '-[0-9]');

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..'
);

const findTrackerIdLines = (): string[] => {
  const result = spawnSync(
    'git',
    ['grep', '-n', '-I', '-E', TRACKER_ID.source, '--', 'src', 'schema'],
    { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  if (result.error || (result.status !== 0 && result.status !== 1)) {
    throw new Error(
      `git grep failed: ${result.error?.message ?? result.stderr}`
    );
  }

  return result.stdout.split('\n').filter(Boolean);
};

describe('public tree hygiene', () => {
  it(
    'has no internal tracker ids in tracked src/ or schema/ files',
    { timeout: 30_000 },
    () => {
      const offenders = findTrackerIdLines().map((line) =>
        line.split(':', 2).join(':')
      );

      expect(
        offenders,
        `internal tracker ids found in the public tree:\n${offenders.join('\n')}`
      ).toEqual([]);
    }
  );
});
