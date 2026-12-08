// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint, type Linter } from 'eslint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../..'
);

const filterNoCycleMessages = (messages: Linter.LintMessage[]) =>
  messages.filter((message) => message.ruleId === 'import-x/no-cycle');

describe('ESLint import-x/no-cycle TypeScript bridge', () => {
  let scratchDir: string;
  let cycleMessages: Linter.LintMessage[];
  let brokenCycleMessages: Linter.LintMessage[];

  beforeAll(async () => {
    scratchDir = fs.mkdtempSync(
      path.join(REPO_ROOT, 'import-cycle-canary-tmp-')
    );

    const cycleDir = path.join(scratchDir, 'cycle');
    const brokenDir = path.join(scratchDir, 'broken');
    fs.mkdirSync(cycleDir);
    fs.mkdirSync(brokenDir);

    fs.writeFileSync(
      path.join(cycleDir, 'a.ts'),
      "import { valueB } from './b';\n\nexport const valueA = 1 + valueB;\n"
    );
    fs.writeFileSync(
      path.join(cycleDir, 'b.ts'),
      "import { valueA } from './a';\n\nexport const valueB = 1 + valueA;\n"
    );

    fs.writeFileSync(
      path.join(brokenDir, 'a.ts'),
      'export const valueA = 1;\n'
    );
    fs.writeFileSync(
      path.join(brokenDir, 'b.ts'),
      "import { valueA } from './a';\n\nexport const valueB = 1 + valueA;\n"
    );

    const eslint = new ESLint({
      cwd: REPO_ROOT,
      overrideConfigFile: path.join(REPO_ROOT, 'eslint.config.mjs'),
    });

    const [cycleResults, brokenResults] = await Promise.all([
      eslint.lintFiles([
        path.join(cycleDir, 'a.ts'),
        path.join(cycleDir, 'b.ts'),
      ]),
      eslint.lintFiles([
        path.join(brokenDir, 'a.ts'),
        path.join(brokenDir, 'b.ts'),
      ]),
    ]);

    cycleMessages = cycleResults.flatMap((result) => result.messages);
    brokenCycleMessages = brokenResults.flatMap((result) => result.messages);
  }, 300_000);

  afterAll(() => {
    fs.rmSync(scratchDir, { recursive: true, force: true });
  });

  it('reports import-x/no-cycle on a deliberate mutual .ts import cycle', () => {
    expect(filterNoCycleMessages(cycleMessages).length).toBeGreaterThan(0);
  });

  it('reports nothing for the same fixture shape once the cycle is broken', () => {
    expect(filterNoCycleMessages(brokenCycleMessages)).toEqual([]);
  });
});
