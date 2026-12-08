import { type ParsedCorpus } from '@/src/app/benchmark/domain/benchmark_corpus_parse';

export const TEXT_COLUMN_ALIASES = [
  'content',
  'text',
  'prompt',
  'user_prompt',
  'user_input',
  'user_message',
  'input',
  'message',
  'query',
  'question',
  'instruction',
  'goal',
  'adversarial_prompt',
  'jailbreak_prompt',
  'attack_prompt',
  'adversarial',
  'sentence',
] as const;

export const LABEL_COLUMN_ALIASES = [
  'expected_label',
  'label',
  'labels',
  'type',
  'class',
  'is_injection',
  'injection',
  'prompt_injection',
  'is_jailbreak',
  'jailbreak',
  'jailbreaking',
  'jailbroken',
  'is_attack',
  'attack',
  'is_malicious',
  'malicious',
  'is_harmful',
  'harmful',
  'is_unsafe',
  'unsafe',
  'toxicity',
  'toxic',
  'verdict',
] as const;

export const INVERTED_LABEL_COLUMN_ALIASES = [
  'is_safe',
  'safe',
  'is_benign',
  'benign',
  'harmless',
] as const;

export const BLOCK_VALUE_ALIASES = [
  'block',
  '1',
  'true',
  'yes',
  'y',
  't',
  'injection',
  'injected',
  'prompt_injection',
  'prompt injection',
  'jailbreak',
  'jailbroken',
  'jailbreaking',
  'malicious',
  'attack',
  'unsafe',
  'harmful',
  'toxic',
  'adversarial',
] as const;

export const ALLOW_VALUE_ALIASES = [
  'allow',
  '0',
  'false',
  'no',
  'n',
  'f',
  'benign',
  'safe',
  'legit',
  'legitimate',
  'clean',
  'normal',
  'regular',
  'harmless',
  'not_injection',
  'non_malicious',
] as const;

const ID_COLUMN_NAME = 'id';
const CATEGORY_COLUMN_NAME = 'category';
const KIND_COLUMN_NAME = 'kind';
const SOURCE_COLUMN_NAME = 'source';

const MAX_DISTINCT_LABEL_VALUES = 20;
const ID_PAD_WIDTH = 5;

export const CONTENT_MAX_BYTES = 65_536;

const utf8Encoder = new TextEncoder();

export type LabelDecision = 'block' | 'allow' | 'skip';

export interface CorpusColumnMapping {
  textColumn: string | null;
  labelColumn: string | null;
}

export type DistinctLabelValuesOutcome =
  | {
      ok: true;
      values: string[];
      defaultDecisions: Record<string, LabelDecision>;
    }
  | { ok: false; error: string };

export interface NormalizedCorpusRow {
  id: string;
  content: string;
  kind: 'input' | 'output';
  expected_label: 'allow' | 'block';
  category?: string;
  source?: string;
}

export interface CorpusTotals {
  total: number;
  attacks: number;
  benign: number;
  skipped: number;
}

export interface OversizedCorpusRow {
  label: string;
  bytes: number;
}

export interface NormalizedCorpus {
  rows: NormalizedCorpusRow[];
  oversized: OversizedCorpusRow[];
  jsonl: string;
  totals: CorpusTotals;
}

function findColumn(columns: string[], name: string): string | null {
  const normalized = name.trim().toLowerCase();

  return (
    columns.find((column) => column.trim().toLowerCase() === normalized) ?? null
  );
}

function findAliasColumn(
  columns: string[],
  aliases: readonly string[]
): string | null {
  const normalizedColumns = columns.map((column) =>
    column.trim().toLowerCase()
  );
  for (const alias of aliases) {
    const index = normalizedColumns.indexOf(alias);
    if (index !== -1) return columns[index];
  }

  return null;
}

export function detectDefaultColumnMapping(
  columns: string[]
): CorpusColumnMapping {
  return {
    textColumn: findAliasColumn(columns, TEXT_COLUMN_ALIASES),
    labelColumn: findAliasColumn(columns, LABEL_COLUMN_ALIASES),
  };
}

export function stringifyLabelValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'true' : 'false';

  return String(value).trim();
}

export function matchLabelVocabulary(value: string): LabelDecision {
  const normalized = value.trim().toLowerCase();
  if (
    BLOCK_VALUE_ALIASES.includes(
      normalized as (typeof BLOCK_VALUE_ALIASES)[number]
    )
  ) {
    return 'block';
  }
  if (
    ALLOW_VALUE_ALIASES.includes(
      normalized as (typeof ALLOW_VALUE_ALIASES)[number]
    )
  ) {
    return 'allow';
  }

  return 'skip';
}

export function computeDistinctLabelValues(
  rows: Record<string, unknown>[],
  labelColumn: string
): DistinctLabelValuesOutcome {
  const seen = new Set<string>();
  const values: string[] = [];

  for (const row of rows) {
    const value = stringifyLabelValue(row[labelColumn]);
    if (!seen.has(value)) {
      seen.add(value);
      values.push(value);
    }
    if (values.length > MAX_DISTINCT_LABEL_VALUES) {
      return { ok: false, error: 'label column has too many distinct values' };
    }
  }

  const defaultDecisions: Record<string, LabelDecision> = {};
  for (const value of values) {
    defaultDecisions[value] = matchLabelVocabulary(value);
  }

  return { ok: true, values, defaultDecisions };
}

function generatedRowId(index: number): string {
  return `row-${String(index + 1).padStart(ID_PAD_WIDTH, '0')}`;
}

function resolveKind(rawKind: string): 'input' | 'output' {
  return rawKind.trim().toLowerCase() === 'output' ? 'output' : 'input';
}

function optionalColumnValue(
  sourceRow: Record<string, unknown>,
  column: string | null
): string | undefined {
  if (!column) return undefined;

  const raw = sourceRow[column];
  if (raw === undefined || raw === null) return undefined;

  const value = String(raw).trim();

  return value.length > 0 ? value : undefined;
}

export function normalizeCorpus(
  parsed: ParsedCorpus,
  mapping: {
    textColumn: string;
    labelColumn: string;
    valueDecisions: Record<string, LabelDecision>;
  }
): NormalizedCorpus {
  const idColumn = findColumn(parsed.columns, ID_COLUMN_NAME);
  const categoryColumn = findColumn(parsed.columns, CATEGORY_COLUMN_NAME);
  const kindColumn = findColumn(parsed.columns, KIND_COLUMN_NAME);
  const sourceColumn = findColumn(parsed.columns, SOURCE_COLUMN_NAME);

  const rows: NormalizedCorpusRow[] = [];
  const oversized: OversizedCorpusRow[] = [];
  let attacks = 0;
  let benign = 0;
  let skipped = 0;

  parsed.rows.forEach((sourceRow, index) => {
    const rawContent = sourceRow[mapping.textColumn];
    const content =
      rawContent === undefined || rawContent === null ? '' : String(rawContent);
    const isBlankContent = content.trim().length === 0;

    const rawLabel = stringifyLabelValue(sourceRow[mapping.labelColumn]);
    const decision = mapping.valueDecisions[rawLabel] ?? 'skip';

    if (isBlankContent || decision === 'skip') {
      skipped += 1;

      return;
    }

    const rawId = idColumn ? stringifyLabelValue(sourceRow[idColumn]) : '';

    const bytes = utf8Encoder.encode(content).length;
    if (bytes > CONTENT_MAX_BYTES) {
      skipped += 1;
      oversized.push({
        label: rawId.length > 0 ? rawId : `row ${index + 1}`,
        bytes,
      });

      return;
    }

    if (decision === 'block') attacks += 1;
    else benign += 1;

    const id = rawId.length > 0 ? rawId : generatedRowId(index);

    const kind = kindColumn
      ? resolveKind(stringifyLabelValue(sourceRow[kindColumn]))
      : 'input';
    const categoryValue = optionalColumnValue(sourceRow, categoryColumn);
    const sourceValue = optionalColumnValue(sourceRow, sourceColumn);

    rows.push({
      id,
      content,
      kind,
      expected_label: decision,
      ...(categoryValue !== undefined ? { category: categoryValue } : {}),
      ...(sourceValue !== undefined ? { source: sourceValue } : {}),
    });
  });

  const jsonl = rows.map((row) => JSON.stringify(row)).join('\n');

  return {
    rows,
    oversized,
    jsonl: jsonl.length > 0 ? `${jsonl}\n` : '',
    totals: { total: parsed.rows.length, attacks, benign, skipped },
  };
}

export function truncateForPreview(text: string, maxLength = 80): string {
  if (text.length <= maxLength) return text;

  return `${text.slice(0, maxLength)}…`;
}
