#!/usr/bin/env node

import { execSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = join(ROOT, 'src/__codegen__/proto');

const run = (cmd) => execSync(cmd, { stdio: 'inherit', cwd: ROOT });

console.log('🚀 Proto Codegen (buf)\n');

console.log('🔧 Running buf generate...');
run('pnpm exec buf generate');

console.log('\n💅 Formatting...');
run(`pnpm exec prettier --write "${OUTPUT_DIR}/**/*.ts"`);

console.log('\n✨ Complete!\n');
