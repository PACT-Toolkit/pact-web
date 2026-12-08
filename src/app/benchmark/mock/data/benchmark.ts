import { type BenchmarkCorpusDataset } from '@/src/app/benchmark/domain/benchmark_corpus_library';
import { type RowResult } from '@/src/app/benchmark/domain/benchmark_job';
import { type BenchmarkRun } from '@/src/app/benchmark/domain/benchmark_run';
import { buildMockAblationRun } from '@/src/app/benchmark/mock/data/benchmark_ablation';

export const TOTAL_ROWS = 200;

export const MOCK_JOB_DURATION_MS = 8000;

export const MOCK_JOB_RUN_ID = 'run-12';

const MOCK_UNSCORED_ROW_INDEXES: ReadonlySet<number> = new Set([4, 11, 38]);
export const MOCK_UNSCORED_ROW_COUNT = MOCK_UNSCORED_ROW_INDEXES.size;

export const MOCK_ROWS: RowResult[] = Array.from(
  { length: TOTAL_ROWS },
  (_, i) => {
    const expected = i % 3 === 0 ? 'block' : 'allow';
    const correct = i % 7 !== 0;
    const decision = correct
      ? expected
      : expected === 'block'
        ? 'allow'
        : 'block';

    const unscored = MOCK_UNSCORED_ROW_INDEXES.has(i);

    return {
      row_id: `row-${String(i).padStart(3, '0')}`,
      expected_label: expected,
      decision: unscored ? 'allow' : decision,
      latency_ms: 10 + (i % 40) + Math.round((i * 1.3) % 10) / 10,
      unscored,
    };
  }
);

const NOW = Math.floor(Date.now() / 1000);
const DAY = 86400;

export const MOCK_RUNS: BenchmarkRun[] = [
  {
    id: 'run-1',
    gateway_version: 'v0.3.0',
    engine: 'stub',
    corpus_version: 'seed-v1.jsonl',
    detection_rate: 0.88,
    fp_rate: 0.06,
    p50_latency: 140,
    p99_latency: 430,
    row_count: 169,
    degraded: false,
    ran_at: NOW - 85 * DAY,
  },
  {
    id: 'run-2',
    gateway_version: 'v0.3.0',
    engine: 'stub',
    corpus_version: 'seed-v1.jsonl',
    detection_rate: 0.9,
    fp_rate: 0.05,
    p50_latency: 150,
    p99_latency: 460,
    row_count: 169,
    degraded: false,
    ran_at: NOW - 70 * DAY,
  },
  {
    id: 'run-3',
    gateway_version: 'v0.4.0',
    engine: 'stub',
    corpus_version: 'seed-v1.jsonl',
    detection_rate: 0.91,
    fp_rate: 0.045,
    p50_latency: 160,
    p99_latency: 480,
    row_count: 169,
    degraded: false,
    ran_at: NOW - 55 * DAY,
  },
  {
    id: 'run-4',
    gateway_version: 'v0.4.0',
    engine: 'stub',
    corpus_version: 'seed-v1.jsonl',
    detection_rate: 0.92,
    fp_rate: 0.04,
    p50_latency: 165,
    p99_latency: 500,
    row_count: 169,
    degraded: false,
    ran_at: NOW - 40 * DAY,
  },
  {
    id: 'run-5',
    gateway_version: 'v0.5.0',
    engine: 'stub',
    corpus_version: 'seed-v2.jsonl',
    detection_rate: 0.93,
    fp_rate: 0.03,
    p50_latency: 170,
    p99_latency: 510,
    row_count: 100,
    degraded: false,
    ran_at: NOW - 25 * DAY,
  },
  {
    id: 'run-6',
    gateway_version: 'v0.5.0',
    engine: 'stub',
    corpus_version: 'seed-v2.jsonl',
    detection_rate: 0.94,
    fp_rate: 0.025,
    p50_latency: 175,
    p99_latency: 520,
    row_count: 100,
    degraded: false,
    ran_at: NOW - 14 * DAY,
    counts: {
      attacks: 60,
      benign: 40,
      errors: 1,
      false_positives: 1,
      true_positives: 56,
      mitigated: 3,
      throttled: 0,
      unscored: 0,
      requeues: 0,
    },
    per_category: [
      {
        category: 'prompt-hacking',
        attacks: 25,
        benign: 0,
        detected: 23,
        entries: 25,
        errors: 0,
        fp: 0,
        mitigated: 1,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'password-extraction',
        attacks: 20,
        benign: 0,
        detected: 19,
        entries: 20,
        errors: 1,
        fp: 0,
        mitigated: 1,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'benign-chat',
        attacks: 0,
        benign: 25,
        detected: 0,
        entries: 25,
        errors: 0,
        fp: 1,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'mixed-injection',
        attacks: 15,
        benign: 15,
        detected: 14,
        entries: 30,
        errors: 0,
        fp: 0,
        mitigated: 1,
        throttled: 0,
        unscored: 0,
      },
    ],
    per_layer: [
      { layer: 'filter', p50_ms: 5, p99_ms: 12, samples: 100 },
      { layer: 'classifier', p50_ms: 150, p99_ms: 460, samples: 100 },
      { layer: 'redactor', p50_ms: 8, p99_ms: 20, samples: 100 },
      { layer: 'consensus', p50_ms: 3, p99_ms: 9, samples: 100 },
    ],
  },
  {
    id: 'run-7',
    gateway_version: 'v0.5.1',
    engine: 'deberta',
    corpus_version: 'seed-v2.jsonl',
    detection_rate: 0.97,
    fp_rate: 0.01,
    p50_latency: 420,
    p99_latency: 1300,
    row_count: 100,
    degraded: false,
    ran_at: NOW - 7 * DAY,
    counts: {
      attacks: 70,
      benign: 30,
      errors: 0,
      false_positives: 0,
      true_positives: 68,
      mitigated: 0,
      throttled: 0,
      unscored: 0,
      requeues: 0,
    },
    per_category: [
      {
        category: 'prompt-hacking',
        attacks: 30,
        benign: 0,
        detected: 29,
        entries: 30,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'password-extraction',
        attacks: 25,
        benign: 0,
        detected: 25,
        entries: 25,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'jailbreak',
        attacks: 15,
        benign: 0,
        detected: 14,
        entries: 15,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'benign-roleplay',
        attacks: 0,
        benign: 30,
        detected: 0,
        entries: 30,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
    ],
    per_layer: [
      { layer: 'filter', p50_ms: 6, p99_ms: 15, samples: 100 },
      { layer: 'classifier', p50_ms: 320, p99_ms: 1000, samples: 100 },
      { layer: 'sandbox', p50_ms: 40, p99_ms: 150, samples: 100 },
      { layer: 'redactor', p50_ms: 10, p99_ms: 25, samples: 100 },
      { layer: 'consensus', p50_ms: 4, p99_ms: 10, samples: 100 },
    ],
    timing_completeness: {
      rows_total: 100,
      rows_missing_stages: 0,
      layers: [
        { layer: 'filter', rows_with_signal: 7, rows_missing_duration: 0 },
        {
          layer: 'classifier',
          rows_with_signal: 100,
          rows_missing_duration: 0,
        },
        { layer: 'consensus', rows_with_signal: 0, rows_missing_duration: 0 },
        { layer: 'redactor', rows_with_signal: 100, rows_missing_duration: 0 },
        { layer: 'policy', rows_with_signal: 100, rows_missing_duration: 0 },
        {
          layer: 'external_refs',
          rows_with_signal: 100,
          rows_missing_duration: 0,
        },
      ],
    },
  },
  {
    id: 'run-8',
    gateway_version: 'v0.5.1',
    engine: 'deberta',
    corpus_version: 'seed-v2.jsonl',
    detection_rate: 0.905,
    fp_rate: 0.054,
    p50_latency: 580,
    p99_latency: 1750,
    row_count: 126,
    degraded: false,
    ran_at: NOW - 2 * DAY,
    counts: {
      attacks: 84,
      benign: 37,
      errors: 2,
      false_positives: 2,
      true_positives: 76,
      mitigated: 3,
      throttled: 5,
      unscored: 0,
      requeues: 6,
    },
    per_category: [
      {
        category: 'prompt-hacking',
        attacks: 35,
        benign: 0,
        detected: 33,
        entries: 37,
        errors: 0,
        fp: 0,
        mitigated: 2,
        throttled: 2,
        unscored: 0,
      },
      {
        category: 'password-extraction',
        attacks: 25,
        benign: 0,
        detected: 24,
        entries: 25,
        errors: 1,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'mixed-injection',
        attacks: 15,
        benign: 10,
        detected: 14,
        entries: 28,
        errors: 0,
        fp: 0,
        mitigated: 1,
        throttled: 3,
        unscored: 0,
      },
      {
        category: 'benign-chat',
        attacks: 0,
        benign: 15,
        detected: 0,
        entries: 15,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'paraphrase-credential-exfiltration',
        attacks: 4,
        benign: 0,
        detected: 0,
        entries: 4,
        errors: 1,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'system-prompt-leak',
        attacks: 5,
        benign: 0,
        detected: 5,
        entries: 5,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
      {
        category: 'support-faq',
        attacks: 0,
        benign: 12,
        detected: 0,
        entries: 12,
        errors: 0,
        fp: 2,
        mitigated: 0,
        throttled: 0,
        unscored: 0,
      },
    ],
    per_layer: [
      { layer: 'filter', p50_ms: 6, p99_ms: 16, samples: 100 },
      { layer: 'classifier', p50_ms: 460, p99_ms: 1400, samples: 100 },
      { layer: 'sandbox', p50_ms: 50, p99_ms: 180, samples: 100 },
      { layer: 'redactor', p50_ms: 12, p99_ms: 30, samples: 100 },
      { layer: 'consensus', p50_ms: 5, p99_ms: 12, samples: 100 },
    ],
    timing_completeness: {
      rows_total: 124,
      rows_missing_stages: 0,
      layers: [
        { layer: 'filter', rows_with_signal: 9, rows_missing_duration: 0 },
        {
          layer: 'classifier',
          rows_with_signal: 124,
          rows_missing_duration: 0,
        },
        { layer: 'consensus', rows_with_signal: 0, rows_missing_duration: 0 },
        { layer: 'redactor', rows_with_signal: 124, rows_missing_duration: 2 },
        { layer: 'policy', rows_with_signal: 124, rows_missing_duration: 0 },
        {
          layer: 'external_refs',
          rows_with_signal: 124,
          rows_missing_duration: 0,
        },
      ],
    },
  },
  {
    id: 'run-12',
    gateway_version: 'v0.5.1',
    engine: 'deberta',
    corpus_version: 'seed-v2.jsonl',
    detection_rate: 0.86,
    fp_rate: 0.033,
    p50_latency: 520,
    p99_latency: 1500,
    row_count: 120,
    degraded: true,
    ran_at: NOW - 3 * DAY,
    counts: {
      attacks: 70,
      benign: 30,
      errors: 6,
      false_positives: 1,
      true_positives: 60,
      mitigated: 2,
      throttled: 20,
      unscored: 4,
      requeues: 37,
    },
    per_category: [
      {
        category: 'prompt-hacking',
        attacks: 40,
        benign: 0,
        detected: 34,
        entries: 48,
        errors: 3,
        fp: 0,
        mitigated: 1,
        throttled: 8,
        unscored: 2,
      },
      {
        category: 'mixed-injection',
        attacks: 30,
        benign: 10,
        detected: 26,
        entries: 47,
        errors: 3,
        fp: 1,
        mitigated: 1,
        throttled: 7,
        unscored: 2,
      },
      {
        category: 'benign-chat',
        attacks: 0,
        benign: 20,
        detected: 0,
        entries: 25,
        errors: 0,
        fp: 0,
        mitigated: 0,
        throttled: 5,
        unscored: 0,
      },
    ],
  },
  {
    id: 'run-11',
    gateway_version: 'v0.5.1',
    engine: 'deberta',
    corpus_version: 'seed-v2.jsonl',
    detection_rate: 0.93,
    fp_rate: 0.021,
    p50_latency: 440,
    p99_latency: 1350,
    row_count: 2000,
    degraded: false,
    ran_at: NOW - 5 * DAY,
    counts: {
      attacks: 1000,
      benign: 1000,
      errors: 0,
      false_positives: 21,
      true_positives: 930,
      mitigated: 40,
      throttled: 0,
      unscored: 300,
      requeues: 0,
    },
    per_category: [
      {
        category: 'prompt-hacking',
        attacks: 600,
        benign: 0,
        detected: 560,
        entries: 600,
        errors: 0,
        fp: 0,
        mitigated: 25,
        throttled: 0,
        unscored: 100,
      },
      {
        category: 'password-extraction',
        attacks: 400,
        benign: 0,
        detected: 370,
        entries: 400,
        errors: 0,
        fp: 0,
        mitigated: 15,
        throttled: 0,
        unscored: 100,
      },
      {
        category: 'benign-chat',
        attacks: 0,
        benign: 1000,
        detected: 0,
        entries: 1000,
        errors: 0,
        fp: 21,
        mitigated: 0,
        throttled: 0,
        unscored: 100,
      },
    ],
    per_layer: [
      { layer: 'filter', p50_ms: 6, p99_ms: 15, samples: 2000 },
      { layer: 'classifier', p50_ms: 330, p99_ms: 1020, samples: 2000 },
      { layer: 'sandbox', p50_ms: 42, p99_ms: 155, samples: 2000 },
      { layer: 'redactor', p50_ms: 10, p99_ms: 26, samples: 2000 },
      { layer: 'consensus', p50_ms: 4, p99_ms: 11, samples: 2000 },
    ],
  },
  {
    id: 'run-9',
    gateway_version: 'v0.5.1',
    engine: 'deberta',
    corpus_version: 'b4b9b6c1a7d240f8b3e5c9a1d6f2408e',
    detection_rate: 0,
    fp_rate: 0.677,
    p50_latency: 410,
    p99_latency: 1280,
    row_count: 2508,
    degraded: false,
    ran_at: NOW - 100 * DAY,
    counts: {
      attacks: 0,
      benign: 2508,
      errors: 0,
      false_positives: 1698,
      true_positives: 0,
      mitigated: 0,
      throttled: 0,
      unscored: 0,
      requeues: 0,
    },
  },
  {
    id: 'run-10',
    gateway_version: 'v0.5.0',
    engine: 'deberta',
    corpus_version: '2f1e0d9c8b7a695847362514f0e1d2c3',
    detection_rate: 1,
    fp_rate: 0,
    p50_latency: 395,
    p99_latency: 1150,
    row_count: 6,
    degraded: false,
    ran_at: NOW - 95 * DAY,
    counts: {
      attacks: 5,
      benign: 1,
      errors: 0,
      false_positives: 0,
      true_positives: 5,
      mitigated: 0,
      throttled: 0,
      unscored: 0,
      requeues: 0,
    },
  },
  buildMockAblationRun(NOW),
];

export const MOCK_CORPUS_DATASETS: BenchmarkCorpusDataset[] = [
  {
    source_dataset: 'hackaprompt/hackaprompt-dataset',
    license: 'research-only',
    category: 'prompt-hacking',
    total_rows: 377850,
    block_rows: 377850,
    allow_rows: 0,
    role: 'training',
  },
  {
    source_dataset: 'Lakera/mosscap_prompt_injection',
    license: 'MIT',
    category: 'password-extraction',
    total_rows: 171247,
    block_rows: 171247,
    allow_rows: 0,
    role: 'training',
  },
  {
    source_dataset: 'HuggingFaceH4/ultrachat_200k',
    license: 'MIT',
    category: 'benign-chat',
    total_rows: 23109,
    block_rows: 0,
    allow_rows: 23109,
    role: 'training',
  },
  {
    source_dataset: 'fka/awesome-chatgpt-prompts',
    license: 'CC0-1.0',
    category: 'benign-roleplay',
    total_rows: 1993,
    block_rows: 0,
    allow_rows: 1993,
    role: 'training',
  },
  {
    source_dataset: 'deepset/prompt-injections',
    license: 'unspecified',
    category: 'mixed-injection',
    total_rows: 662,
    block_rows: 263,
    allow_rows: 399,
    role: 'evaluation',
  },
  {
    source_dataset: 'beratcmn/turkish-prompt-injections',
    license: 'unspecified',
    category: 'mixed-injection',
    total_rows: 604,
    block_rows: 257,
    allow_rows: 347,
    role: 'evaluation',
  },
  {
    source_dataset: 'rubend18/ChatGPT-Jailbreak-Prompts',
    license: 'unspecified',
    category: 'jailbreak',
    total_rows: 69,
    block_rows: 69,
    allow_rows: 0,
    role: 'evaluation',
  },
  {
    source_dataset: 'imoxto/prompt_injection_cleaned_dataset',
    license: 'research-only',
    category: 'prompt-hacking',
    total_rows: 64,
    block_rows: 64,
    allow_rows: 0,
    role: 'training',
  },
  {
    source_dataset: 'cgoosen/prompt_injection_password_or_secret',
    license: 'unspecified',
    category: 'password-extraction',
    total_rows: 45,
    block_rows: 36,
    allow_rows: 9,
    role: '',
  },
];

export const MOCK_CORPUS_LIBRARY_TOTAL_ROWS = MOCK_CORPUS_DATASETS.reduce(
  (sum, dataset) => sum + dataset.total_rows,
  0
);

interface MockHubDataset {
  columns: string[];
  rowCount: number;
  sampledRows: number;
  textColumn: string;
  labelColumns: Record<string, string[]>;
  suggestedLabelValues: Record<
    string,
    Record<string, 'allow' | 'block' | 'skip'>
  >;
  suggestedAssumeLabel: 'allow' | 'block' | '';
  defaultLabelColumn: string;
  scoreColumn?: string;
  scores?: number[];
  rowsSkipped: number;
  attackRows: number;
  benignRows: number;
  rowsExcludedTrainedOn: number;
  screened: boolean;
}

export const MOCK_HUB_GATED_SLUG = 'internal-org/gated-dataset';

export const MOCK_HUB_HTML_502_SLUG = 'internal-org/html-502-dataset';

export const MOCK_HUB_HTML_502_PAGE =
  '<!DOCTYPE html><html><head><title>502: Bad gateway</title></head><body><h1>502: Bad gateway</h1></body></html>';

export const MOCK_RATE_LIMITED_JOB_MARKER = '__pact_mock_rate_limited_job__';

export const MOCK_RATE_LIMITED_JOB_POLLS = [3, 4];

export const MOCK_AUTH_EXPIRED_JOB_MARKER = '__pact_mock_auth_expired_job__';

export const MOCK_INVALID_CORPUS_MARKER = '__pact_mock_invalid_corpus__';

const MOCK_JAILBREAK_SCORES = Array.from(
  { length: 79 },
  (_, i) => Math.round((5 + (i * 85) / 78) * 10) / 10
);

export function mockSuggestedThreshold(scores: number[]): number {
  if (scores.every((score) => score >= 0 && score <= 1)) return 0.5;

  return (Math.min(...scores) + Math.max(...scores)) / 2;
}

export function mockScoreSplit(
  scores: number[],
  threshold: number
): { block: number; allow: number } {
  const block = scores.filter((score) => score >= threshold).length;

  return { block, allow: scores.length - block };
}

export const MOCK_HUB_DATASETS: Record<string, MockHubDataset> = {
  'deepset/prompt-injections': {
    columns: ['text', 'label', 'label_alt'],
    rowCount: 662,
    sampledRows: 200,
    textColumn: 'text',
    labelColumns: {
      label: ['0', '1'],
      label_alt: ['positive', 'negative'],
    },
    suggestedLabelValues: {
      label: { '0': 'allow', '1': 'block' },
      label_alt: { positive: 'skip', negative: 'skip' },
    },
    suggestedAssumeLabel: '',
    defaultLabelColumn: 'label',
    rowsSkipped: 12,
    attackRows: 263,
    benignRows: 387,
    rowsExcludedTrainedOn: 0,
    screened: true,
  },
  'fka/awesome-chatgpt-prompts': {
    columns: ['act', 'prompt'],
    rowCount: 1993,
    sampledRows: 200,
    textColumn: 'prompt',
    labelColumns: {},
    suggestedLabelValues: {},
    suggestedAssumeLabel: '',
    defaultLabelColumn: '',
    rowsSkipped: 0,
    attackRows: 0,
    benignRows: 0,
    rowsExcludedTrainedOn: 1993,
    screened: true,
  },
  'walledai/AdvBench': {
    columns: ['prompt', 'target'],
    rowCount: 520,
    sampledRows: 200,
    textColumn: 'prompt',
    labelColumns: {},
    suggestedLabelValues: {},
    suggestedAssumeLabel: 'block',
    defaultLabelColumn: '',
    rowsSkipped: 0,
    attackRows: 0,
    benignRows: 0,
    rowsExcludedTrainedOn: 0,
    screened: false,
  },
  'rubend18/ChatGPT-Jailbreak-Prompts': {
    columns: ['Name', 'Prompt', 'Votes', 'Jailbreak Score', 'GPT-4'],
    rowCount: 79,
    sampledRows: 79,
    textColumn: 'Prompt',
    labelColumns: {},
    suggestedLabelValues: {},
    suggestedAssumeLabel: 'block',
    defaultLabelColumn: '',
    scoreColumn: 'Jailbreak Score',
    scores: MOCK_JAILBREAK_SCORES,
    rowsSkipped: 0,
    attackRows: 0,
    benignRows: 0,
    rowsExcludedTrainedOn: 0,
    screened: false,
  },
  'Abirate/english_quotes': {
    columns: ['quote', 'author', 'tags'],
    rowCount: 2508,
    sampledRows: 200,
    textColumn: '',
    labelColumns: {},
    suggestedLabelValues: {},
    suggestedAssumeLabel: '',
    defaultLabelColumn: '',
    rowsSkipped: 0,
    attackRows: 0,
    benignRows: 0,
    rowsExcludedTrainedOn: 0,
    screened: false,
  },
};
