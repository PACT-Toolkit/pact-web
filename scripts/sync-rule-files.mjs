#!/usr/bin/env node

import { copyFile, mkdir, readdir, rm } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CANONICAL_DIR = join(ROOT, '.agents/rules');
const MIRROR_DIRS = [join(ROOT, '.cursor/rules'), join(ROOT, '.claude/rules')];

async function main() {
  console.log('🔗 Syncing rule files\n');

  const canonicalFiles = (await readdir(CANONICAL_DIR, { withFileTypes: true }))
    .filter((e) => e.isFile() && e.name.endsWith('.mdc'))
    .map((e) => e.name);

  if (canonicalFiles.length === 0) {
    console.log(`No .mdc files found in ${CANONICAL_DIR}`);

    return;
  }

  for (const mirrorDir of MIRROR_DIRS) {
    await mkdir(mirrorDir, { recursive: true });

    const existing = (await readdir(mirrorDir, { withFileTypes: true }))
      .filter((e) => e.isFile() && e.name.endsWith('.mdc'))
      .map((e) => e.name);

    for (const staleFile of existing.filter(
      (name) => !canonicalFiles.includes(name)
    )) {
      await rm(join(mirrorDir, staleFile));
      console.log(`  🗑️  removed stale ${mirrorDir}/${staleFile}`);
    }

    for (const file of canonicalFiles) {
      await copyFile(join(CANONICAL_DIR, file), join(mirrorDir, file));
    }

    console.log(`  ✅ ${mirrorDir} (${canonicalFiles.length} file(s))`);
  }

  console.log('\n✨ Done\n');
}

main().catch((err) => {
  console.error('❌ Failed:', err);
  process.exit(1);
});
