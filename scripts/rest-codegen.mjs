#!/usr/bin/env node

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { readdir, mkdir, rm, writeFile, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import { splitHooksFile } from './orval-post-processing.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_DIR = join(ROOT, 'schema');
const OUTPUT_DIR = join(ROOT, 'src/__codegen__/rest');
const TEMP_DIR = join(ROOT, '.rest-codegen-temp');

const run = (cmd) => execSync(cmd, { stdio: 'inherit', cwd: ROOT });

const cleanDir = async (dir) => {
  if (existsSync(dir)) await rm(dir, { recursive: true });
  await mkdir(dir, { recursive: true });
};

const convertToOpenApi = (serviceName) => {
  const swaggerPath = join(SCHEMA_DIR, serviceName, 'swagger.yaml');
  const openApiPath = join(TEMP_DIR, `${serviceName}.openapi.yaml`);

  run(
    `pnpm exec swagger2openapi "${swaggerPath}" -o "${openApiPath}" --yaml --patch`
  );

  return openApiPath;
};

const normalizeSubPropertyRefs = async (openApiPath) => {
  const content = await readFile(openApiPath, 'utf-8');

  const subPropRefPattern =
    /\$ref:\s*["']#\/components\/schemas\/([^/]+)\/properties\/([^"'\s]+)["']/g;

  if (!subPropRefPattern.test(content)) return;

  const lines = content.split('\n');
  const resolvedLines = lines.map((line) => {
    const match = line.match(
      /^(\s*)\$ref:\s*["']#\/components\/schemas\/([^/]+)\/properties\/([^"'\s]+)["']\s*$/
    );
    if (!match) return line;

    const [, indent, schemaName, propName] = match;

    const propSchema = findPropertySchema(lines, schemaName, propName);
    if (!propSchema) return line;

    return propSchema.map((schemaLine) => `${indent}${schemaLine}`).join('\n');
  });

  await writeFile(openApiPath, resolvedLines.join('\n'));
};

const stripPathPrefix = async (openApiPath, prefix) => {
  if (!prefix) return;

  const content = await readFile(openApiPath, 'utf-8');
  const lines = content.split('\n');

  let inPaths = false;
  const rewritten = lines.map((line) => {
    const trimmed = line.trimStart();
    const indent = line.length - trimmed.length;

    if (indent === 0 && trimmed.length > 0) {
      inPaths = trimmed === 'paths:';

      return line;
    }
    if (!inPaths) return line;

    const match = line.match(/^(\s+)('|"|)(\/[^'"\s]*)\2:\s*$/);
    if (!match) return line;

    const [, lead, quote, pathKey] = match;
    if (!pathKey.startsWith(prefix)) return line;

    const stripped = pathKey.slice(prefix.length) || '/';

    return `${lead}${quote}${stripped}${quote}:`;
  });

  await writeFile(openApiPath, rewritten.join('\n'));
};

const findPropertySchema = (lines, schemaName, propName) => {
  let inSchemas = false;
  let inTargetSchema = false;
  let inProperties = false;
  let inTargetProp = false;
  let schemaIndent = -1;
  let propsIndent = -1;
  let propIndent = -1;
  const result = [];

  for (const line of lines) {
    const trimmed = line.trimStart();
    const indent = line.length - trimmed.length;

    if (trimmed === 'schemas:') {
      inSchemas = true;
      schemaIndent = indent;
      continue;
    }

    if (inSchemas && !inTargetSchema) {
      if (indent <= schemaIndent && trimmed.length > 0) {
        inSchemas = false;
        continue;
      }
      if (trimmed === `${schemaName}:`) {
        inTargetSchema = true;
        schemaIndent = indent;
        continue;
      }
    }

    if (inTargetSchema && !inProperties) {
      if (indent <= schemaIndent && trimmed.length > 0) break;
      if (trimmed === 'properties:') {
        inProperties = true;
        propsIndent = indent;
        continue;
      }
    }

    if (inProperties && !inTargetProp) {
      if (indent <= propsIndent && trimmed.length > 0) break;
      if (trimmed === `${propName}:`) {
        inTargetProp = true;
        propIndent = indent;
        continue;
      }
    }

    if (inTargetProp) {
      if (indent <= propIndent && trimmed.length > 0) break;
      result.push(line.slice(propIndent + 2));
    }
  }

  return result.length > 0 ? result : null;
};

const readServiceOverrides = async (serviceName) => {
  const configPath = join(SCHEMA_DIR, serviceName, 'services.config.json');
  if (!existsSync(configPath)) return {};
  try {
    return JSON.parse(await readFile(configPath, 'utf-8'));
  } catch {
    return {};
  }
};

const generateOrvalConfig = async (services) => {
  const overrides = await Promise.all(services.map(readServiceOverrides));
  const configs = services
    .map((name, i) => {
      const inputPath = `.rest-codegen-temp/${name}.openapi.yaml`;
      const outputDir = `src/__codegen__/rest/${name}`;
      const baseUrl = overrides[i].baseUrl ?? `/api/pact/${name}`;

      return `  '${name}': {
    input: '${inputPath}',
    output: {
      mode: 'split',
      target: '${outputDir}/hooks.ts',
      schemas: '${outputDir}/types',
      client: 'swr',
      baseUrl: '${baseUrl}',
      override: {
        mutator: {
          path: './src/__codegen__/rest/custom_fetch.ts',
          name: 'customFetch',
        },
        query: {
          useQuery: true,
          useMutation: true,
          signal: true,
        },
      },
    },
  },`;
    })
    .join('\n');

  const configContent = `import { defineConfig } from 'orval';

export default defineConfig({
${configs}
});
`;

  const configPath = join(ROOT, 'orval.config.ts');
  await writeFile(configPath, configContent);

  run(`pnpm exec prettier --write "${configPath}"`);
};

const generateCustomFetch = async () => {
  const content = `/**
 * Auto-generated shared fetch for every orval-generated client (wired in as
 * the orval \`override.mutator\`).
 * Do not edit manually - the template lives in scripts/rest-codegen.mjs;
 * run \`pnpm rest:codegen\` to regenerate.
 */

/**
 * Body decoding is content-type-aware: JSON.parse runs only when the
 * response declares a JSON media type. The real gateway returns text/plain
 * authz errors ("missing required permission"), which an unconditional
 * JSON.parse turns into a thrown SyntaxError, masking the resolved 403
 * from permission gates like isForbiddenError.
 * A declared-JSON body that fails to parse still resolves as raw text
 * instead of throwing, so proxy-injected error pages cannot crash a
 * query either.
 */
const parseBody = (contentType: string | null, body: string): unknown => {
  if (!contentType?.toLowerCase().includes('json')) return body;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};

/**
 * A non-2xx body that is markup (a CDN or proxy error page replacing
 * the gateway's JSON) is never
 * handed to callers: they would render it as an error message. The gateway
 * never answers with HTML, so a declared text/html type or a body that opens
 * with a tag marks an upstream page.
 */
const isMarkup = (contentType: string | null, body: string): boolean =>
  Boolean(contentType?.toLowerCase().includes('html')) ||
  /^\\s*<[!a-z]/i.test(body);

/**
 * Behavior contract, relied on by consumers such as
 * isForbiddenError in src/framework/http/response_status.ts:
 * customFetch never throws on HTTP status - every response, non-2xx
 * included, resolves as \`{ data, status, headers }\`. The one change to
 * \`data\`: it is undefined for a non-2xx markup body (see isMarkup).
 */
export const customFetch = async <T>(
  url: string,
  options: RequestInit
): Promise<T> => {
  const res = await fetch(url, options);

  const body = [204, 205, 304].includes(res.status) ? null : await res.text();
  const contentType = res.headers.get('content-type');
  const data = !body
    ? {}
    : !res.ok && isMarkup(contentType, body)
      ? undefined
      : parseBody(contentType, body);

  return { data, status: res.status, headers: res.headers } as T;
};
`;

  await writeFile(join(OUTPUT_DIR, 'custom_fetch.ts'), content);
};

const generateIndexFile = async (serviceName) => {
  const dir = join(OUTPUT_DIR, serviceName);
  const indexContent = `/**
 * Auto-generated barrel file for ${serviceName}
 * Do not edit manually - run \`pnpm rest:codegen\` to regenerate
 */

export * from './fetchers';
export * from './hooks';
export * from './types';
`;

  await writeFile(join(dir, 'index.ts'), indexContent);
};

const toCamelCase = (str) =>
  str.replace(/-([a-z])/g, (_, char) => char.toUpperCase());

const generateTopLevelIndex = async (services) => {
  const exports = services
    .map((s) => `export * as ${toCamelCase(s)} from './${s}';`)
    .join('\n');

  const content = `/**
 * Auto-generated barrel file for REST API
 * Do not edit manually - run \`pnpm rest:codegen\` to regenerate
 */

${exports}
`;

  await writeFile(join(OUTPUT_DIR, 'index.ts'), content);
};

async function main() {
  console.log('🚀 REST API Codegen (Orval)\n');

  await Promise.all([cleanDir(TEMP_DIR), cleanDir(OUTPUT_DIR)]);
  await generateCustomFetch();

  let entries;
  try {
    entries = await readdir(SCHEMA_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.log(
        'No schema/ directory found. Create schema/{service}/services.config.json to add a service.'
      );

      return;
    }
    throw err;
  }

  const services = entries
    .filter(
      (e) =>
        e.isDirectory() && existsSync(join(SCHEMA_DIR, e.name, 'swagger.yaml'))
    )
    .map((e) => e.name);

  if (services.length === 0) {
    console.log('No services found with swagger.yaml files.');

    return;
  }

  console.log(`📌 Found: ${services.join(', ')}\n`);

  console.log('📄 Converting Swagger to OpenAPI 3.x...');
  for (const name of services) {
    const openApiPath = convertToOpenApi(name);
    await normalizeSubPropertyRefs(openApiPath);
    const { stripPathPrefix: prefix } = await readServiceOverrides(name);
    await stripPathPrefix(openApiPath, prefix);
    console.log(`✅ ${name}`);
  }

  console.log('\n⚙️  Generating Orval config...');
  await generateOrvalConfig(services);

  console.log('\n🔧 Running Orval...');
  run('pnpm exec orval');

  console.log('\n🔀 Splitting hooks from fetchers...');
  await Promise.all(services.map((name) => splitHooksFile(name, OUTPUT_DIR)));

  console.log('\n📦 Generating index files...');
  await Promise.all(services.map(generateIndexFile));
  await generateTopLevelIndex(services);

  if (existsSync(TEMP_DIR)) await rm(TEMP_DIR, { recursive: true });

  console.log('\n💅 Formatting...');
  run(`pnpm exec prettier --write "${OUTPUT_DIR}/**/*.ts"`);

  console.log('\n✨ Complete!\n');
}

main().catch((err) => {
  console.error('❌ Failed:', err);
  process.exit(1);
});
