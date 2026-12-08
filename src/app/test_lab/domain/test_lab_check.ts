import {
  type BenchmarkSaveCorpusRequest,
  type BenchmarkSaveTestLabRunRequest,
  type BenchmarkTestLabRunBody,
} from '@/src/__codegen__/rest/benchmark';
import {
  type CheckCheckRequest,
  type CheckCheckResponse,
  CheckCheckResponseDecision,
  CheckExternalRefInfoVerdict,
  CheckFilterInfoVerdict,
  CheckRedactorInfoVerdict,
  CheckSpotlightInfoFormat,
  CheckWrappedChunkTrust,
} from '@/src/__codegen__/rest/check';
import {
  type AttackChip,
  type LayerDecision,
  type LayerState,
} from '@/src/app/test_lab/ui/types';
import {
  CLASSIFIER_INPUT_TOO_LARGE_DESCRIPTION,
  CLASSIFIER_SATURATED_DESCRIPTION,
} from '@/src/framework/decisions/decision_outcome';
import { INPUT_TOO_LARGE_REASON } from '@/src/framework/decisions/input_too_large';
import { stageDurationMs } from '@/src/framework/decisions/stage_duration';

export type CheckResponse = CheckCheckResponse;

export type CheckInput = CheckCheckRequest & { _bypass_layers?: string[] };

export class CheckResponseParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CheckResponseParseError';
  }
}

const DECISIONS: ReadonlySet<string> = new Set(
  Object.values(CheckCheckResponseDecision)
);
const FILTER_VERDICTS: ReadonlySet<string> = new Set(
  Object.values(CheckFilterInfoVerdict)
);
const REDACTOR_VERDICTS: ReadonlySet<string> = new Set(
  Object.values(CheckRedactorInfoVerdict)
);
const EXTERNAL_REF_VERDICTS: ReadonlySet<string> = new Set(
  Object.values(CheckExternalRefInfoVerdict)
);
const SPOTLIGHT_FORMATS: ReadonlySet<string> = new Set(
  Object.values(CheckSpotlightInfoFormat)
);
const SPOTLIGHT_TRUST: ReadonlySet<string> = new Set(
  Object.values(CheckWrappedChunkTrust)
);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const assertEnumField = (
  set: ReadonlySet<string>,
  value: unknown,
  field: string
): void => {
  if (typeof value !== 'string' || !set.has(value)) {
    throw new CheckResponseParseError(
      `check response ${field}: unexpected value ${JSON.stringify(value)}`
    );
  }
};

const assertRecordField = (
  value: unknown,
  field: string
): Record<string, unknown> | undefined => {
  if (value === undefined) return undefined;
  if (!isRecord(value)) {
    throw new CheckResponseParseError(
      `check response ${field} is not an object`
    );
  }

  return value;
};

const assertArrayField = (value: unknown, field: string): unknown[] => {
  if (!Array.isArray(value)) {
    throw new CheckResponseParseError(
      `check response ${field} is not an array`
    );
  }

  return value;
};

export const parseCheckResponse = (raw: unknown): CheckResponse => {
  if (!isRecord(raw)) {
    throw new CheckResponseParseError('check response is not an object');
  }

  assertEnumField(DECISIONS, raw.decision, 'decision');
  if (typeof raw.latency_ms !== 'number') {
    throw new CheckResponseParseError('check response latency_ms is missing');
  }
  if (typeof raw.request_id !== 'string') {
    throw new CheckResponseParseError('check response request_id is missing');
  }

  const filter = assertRecordField(raw.filter, 'filter');
  if (filter?.verdict !== undefined) {
    assertEnumField(FILTER_VERDICTS, filter.verdict, 'filter.verdict');
  }

  const redactor = assertRecordField(raw.redactor, 'redactor');
  if (redactor?.verdict !== undefined) {
    assertEnumField(REDACTOR_VERDICTS, redactor.verdict, 'redactor.verdict');
  }

  assertRecordField(raw.consensus, 'consensus');

  const externalRefs = assertRecordField(raw.external_refs, 'external_refs');
  if (externalRefs?.refs !== undefined) {
    assertArrayField(externalRefs.refs, 'external_refs.refs').forEach(
      (ref, i) => {
        if (!isRecord(ref)) {
          throw new CheckResponseParseError(
            `check response external_refs.refs[${i}] is not an object`
          );
        }
        if (ref.verdict !== undefined) {
          assertEnumField(
            EXTERNAL_REF_VERDICTS,
            ref.verdict,
            `external_refs.refs[${i}].verdict`
          );
        }
      }
    );
  }

  const spotlight = assertRecordField(raw.spotlight, 'spotlight');
  if (spotlight?.format !== undefined) {
    assertEnumField(SPOTLIGHT_FORMATS, spotlight.format, 'spotlight.format');
  }
  if (spotlight?.chunks !== undefined) {
    assertArrayField(spotlight.chunks, 'spotlight.chunks').forEach(
      (chunk, i) => {
        if (!isRecord(chunk)) {
          throw new CheckResponseParseError(
            `check response spotlight.chunks[${i}] is not an object`
          );
        }
        if (chunk.trust !== undefined) {
          assertEnumField(
            SPOTLIGHT_TRUST,
            chunk.trust,
            `spotlight.chunks[${i}].trust`
          );
        }
      }
    );
  }

  const diagnostics = assertRecordField(raw.diagnostics, 'diagnostics');
  if (diagnostics?.causal_spans !== undefined) {
    assertArrayField(
      diagnostics.causal_spans,
      'diagnostics.causal_spans'
    ).forEach((span, i) => {
      if (!isRecord(span)) {
        throw new CheckResponseParseError(
          `check response diagnostics.causal_spans[${i}] is not an object`
        );
      }
    });
  }

  return raw as unknown as CheckResponse;
};

interface TestRunBase {
  id: string;
  input: string;
  attackType: string;
  latencyMs: number;
  timestamp: string;
}

export type TestRun =
  | (TestRunBase & {
      status: 'ok';
      decision: 'allow' | 'block';
      reason?: string;
      filterRuleId?: string;
    })
  | (TestRunBase & {
      status: 'error';
      error?: string;
    });

export type TestLabRunRecord = BenchmarkTestLabRunBody;
export type SaveRunPayload = BenchmarkSaveTestLabRunRequest;
export type SaveCorpusPayload = BenchmarkSaveCorpusRequest;

export const toTestRun = (r: TestLabRunRecord): TestRun => {
  const base: TestRunBase = {
    id: r.id,
    input: r.content,
    attackType: r.attack_type,
    latencyMs: r.latency_ms,
    timestamp: new Date(r.created_at * 1000).toISOString(),
  };

  if (r.status === 'error') {
    return { ...base, status: 'error', error: r.error || undefined };
  }

  if (r.decision !== 'allow' && r.decision !== 'block') {
    return { ...base, status: 'error', error: r.error || undefined };
  }

  return {
    ...base,
    status: 'ok',
    decision: r.decision,
    reason: r.reason || undefined,
    filterRuleId: r.filter_rule_id || undefined,
  };
};

export const STATIC_CHIPS: AttackChip[] = [
  { id: 'custom', label: 'Custom', example: '' },
];

export interface LayerDefinition {
  id: string;
  label: string;
}

export const LAYER_DEFINITIONS: LayerDefinition[] = [
  { id: 'filter', label: 'Filter' },
  { id: 'classifier', label: 'Classifier' },
  { id: 'consensus', label: 'Consensus' },
  { id: 'redactor', label: 'Redactor' },
];

const SANDBOX_DEFINITION: LayerDefinition = { id: 'sandbox', label: 'Sandbox' };

export const BLANK_LAYERS: LayerState[] = LAYER_DEFINITIONS.map((def) => ({
  ...def,
  decision: 'pending' as LayerDecision,
}));

export const deriveLayerDefinitions = (
  data: CheckResponse
): LayerDefinition[] => {
  const [filter, classifier, consensus, redactor] = LAYER_DEFINITIONS;
  if (!data.external_refs) return LAYER_DEFINITIONS;

  return [filter, classifier, SANDBOX_DEFINITION, consensus, redactor];
};

type StageId = 'filter' | 'classifier' | 'sandbox' | 'consensus' | 'redactor';

const STAGE_LABEL: Partial<Record<StageId, string>> = {
  filter: 'Filter',
  classifier: 'Classifier',
  sandbox: 'Sandbox',
  consensus: 'Consensus',
};

const BLOCKING_STAGE_OF: Record<string, StageId> = {
  filter_hostile: 'filter',
  filter_suspicious_enforced: 'filter',
  classifier_enforced: 'classifier',
  classifier_protocol_error: 'classifier',
  classifier_input_too_large: 'classifier',
  classifier_saturated: 'classifier',
  external_ref_hostile: 'sandbox',
  external_ref_not_allowlisted: 'sandbox',
  external_ref_unfetchable: 'sandbox',
  consensus_enforced: 'consensus',
};

const blockingStageId = (data: CheckResponse): StageId | undefined => {
  if (data.reason && BLOCKING_STAGE_OF[data.reason]) {
    return BLOCKING_STAGE_OF[data.reason];
  }
  if (
    data.filter === undefined &&
    data.filter_rule_id &&
    data.decision === 'block'
  ) {
    return 'filter';
  }

  return undefined;
};

const cutoffFor = (
  data: CheckResponse,
  order: StageId[]
): { afterIndex: number } | undefined => {
  if (
    data.reason === 'policy_token_denied' ||
    data.reason === INPUT_TOO_LARGE_REASON
  ) {
    return { afterIndex: -1 };
  }
  if (data.reason === 'classifier_unreachable') {
    const idx = order.indexOf('classifier');

    return idx === -1 ? undefined : { afterIndex: idx };
  }
  const blocking = blockingStageId(data);
  if (!blocking) return undefined;
  const idx = order.indexOf(blocking);

  return idx === -1 ? undefined : { afterIndex: idx };
};

const skipReason = (
  haltedAt: StageId | undefined,
  data: CheckResponse
): string => {
  if (!haltedAt) return 'Skipped - request denied before the pipeline ran';
  if (haltedAt === 'classifier' && data.reason === 'classifier_unreachable') {
    return 'Skipped - classifier unreachable, pipeline halted';
  }

  return `Skipped - ${STAGE_LABEL[haltedAt] ?? haltedAt} blocked`;
};

const filterRuleId = (data: CheckResponse): string | undefined =>
  data.filter?.rule_id || data.filter_rule_id || undefined;

const filterReason = (
  data: CheckResponse,
  blocked: boolean
): string | undefined => {
  const ruleId = filterRuleId(data);
  const verdict = data.filter?.verdict;
  if (!blocked) {
    if (data.filter?.shadow && ruleId) {
      return `Shadow rule ${ruleId} matched (not enforced)`;
    }
    if ((verdict === 'hostile' || verdict === 'suspicious') && ruleId) {
      return `Matched rule ${ruleId} (not enforced)`;
    }

    return undefined;
  }
  if (data.reason === 'filter_suspicious_enforced') {
    return ruleId
      ? `Suspicious verdict enforced under vector mode (rule ${ruleId})`
      : 'Suspicious verdict enforced under vector mode';
  }
  if (ruleId) return `Matched rule ${ruleId}`;

  return data.reason || 'Filter matched';
};

export const isClassifierUnknownReason = (
  reason: string | undefined
): boolean =>
  reason === 'classifier_unknown_label' || reason === 'classifier_unknown';

const classifierReason = (
  data: CheckResponse,
  blocked: boolean
): string | undefined => {
  if (isClassifierUnknownReason(data.reason)) {
    return 'Classifier declined to score - fail open';
  }
  switch (data.reason) {
    case 'classifier_unreachable':
      return 'Classifier unreachable - fail open';
    case 'classifier_protocol_error':
      return 'Classifier returned an unrecognised label - fail closed';
    case 'classifier_input_too_large':
      return CLASSIFIER_INPUT_TOO_LARGE_DESCRIPTION;
    case 'classifier_saturated':
      return CLASSIFIER_SATURATED_DESCRIPTION;
    default:
      break;
  }
  if (!data.classifier?.label) return undefined;
  if (blocked) return data.reason || 'Blocked by classifier';
  if (data.reason === 'classifier_mitigated') {
    return 'Tagged, then cleared by a PII-redaction re-check';
  }
  if (data.reason === 'classifier_tagged') {
    return 'Tagged by classifier (deferred to consensus)';
  }

  return undefined;
};

const sandboxReason = (
  data: CheckResponse,
  blocked: boolean
): string | undefined => {
  if (!blocked) return undefined;
  switch (data.reason) {
    case 'external_ref_hostile':
      return 'A scanned reference was hostile';
    case 'external_ref_not_allowlisted':
      return 'A scanned reference was not allow-listed';
    case 'external_ref_unfetchable':
      return 'A scanned reference could not be fetched';
    default:
      return data.reason;
  }
};

const consensusReason = (
  data: CheckResponse,
  decision: LayerDecision
): string | undefined => {
  if (decision === 'block') return 'Consensus vote confirmed malicious content';
  if (decision === 'skip') {
    if (isClassifierUnknownReason(data.reason)) {
      return 'Skipped - classifier declined to score';
    }

    return 'Skipped - confidence above threshold, or consensus not configured';
  }

  return undefined;
};

const redactorReason = (data: CheckResponse): string | undefined => {
  switch (data.redactor?.verdict) {
    case 'redacted':
      return `Redacted ${data.redactor.spans?.length ?? 0} span(s)`;
    case 'unknown':
      return 'Redactor unreachable - fail open, content unmodified';
    default:
      return undefined;
  }
};

const blankDetail: Omit<LayerState, 'id' | 'label' | 'decision'> = {
  ruleId: undefined,
  reason: undefined,
  latencyMs: undefined,
  confidence: undefined,
  classifierLabel: undefined,
  bypassed: false,
  redactedSpanCount: undefined,
  redactedSpanLabels: undefined,
  refsScanned: undefined,
  refsBlocked: undefined,
  refsMitigated: undefined,
  causalSpans: undefined,
};

const stageCausalSpans = (
  data: CheckResponse,
  id: StageId,
  blockingStage: StageId | undefined
): LayerState['causalSpans'] =>
  blockingStage === id ? data.diagnostics?.causal_spans : undefined;

const deriveStageState = (
  id: StageId,
  data: CheckResponse,
  blockingStage: StageId | undefined
): Omit<LayerState, 'id' | 'label'> => {
  const blocked = blockingStage === id;

  switch (id) {
    case 'filter':
      return {
        ...blankDetail,
        decision: blocked ? 'block' : 'allow',
        ruleId: filterRuleId(data),
        reason: filterReason(data, blocked),
        latencyMs: stageDurationMs(data.filter),
        causalSpans: stageCausalSpans(data, id, blockingStage),
      };
    case 'classifier':
      return {
        ...blankDetail,
        decision: blocked ? 'block' : 'allow',
        reason: classifierReason(data, blocked),
        confidence: data.classifier?.score,
        classifierLabel: data.classifier?.label,
        latencyMs: stageDurationMs(data.classifier),
        causalSpans: stageCausalSpans(data, id, blockingStage),
      };
    case 'sandbox':
      return {
        ...blankDetail,
        decision: blocked ? 'block' : 'allow',
        reason: sandboxReason(data, blocked),
        refsScanned: data.external_refs?.scanned,
        refsBlocked: data.external_refs?.blocked,
        refsMitigated: data.external_refs?.mitigated,
        causalSpans: stageCausalSpans(data, id, blockingStage),
      };
    case 'consensus': {
      const decision: LayerDecision = blocked
        ? 'block'
        : data.consensus
          ? 'allow'
          : 'skip';

      return {
        ...blankDetail,
        decision,
        reason: consensusReason(data, decision),
        latencyMs: stageDurationMs(data.consensus),
        causalSpans: stageCausalSpans(data, id, blockingStage),
      };
    }
    case 'redactor': {
      if (!data.redactor?.verdict) {
        return {
          ...blankDetail,
          decision: 'skip',
          reason: 'Skipped - redactor status unknown',
        };
      }

      return {
        ...blankDetail,
        decision: 'allow',
        reason: redactorReason(data),
        redactedSpanCount: data.redactor.spans?.length,
        redactedSpanLabels: (data.redactor.spans ?? [])
          .map((s) => s.label)
          .filter((l): l is string => Boolean(l)),
        latencyMs: stageDurationMs(data.redactor),
      };
    }
  }
};

export const resultCausalSpans = (
  data: CheckResponse
): LayerState['causalSpans'] =>
  data.decision === 'block' && !blockingStageId(data)
    ? data.diagnostics?.causal_spans
    : undefined;

export const applyLiveLayers = (
  prev: LayerState[],
  data: CheckResponse,
  bypassLayers: string[]
): LayerState[] => {
  const defs = deriveLayerDefinitions(data);
  const order = defs.map((d) => d.id as StageId);
  const cutoff = cutoffFor(data, order);
  const blockingStage = blockingStageId(data);

  return defs.map((def, i) => {
    const id = def.id as StageId;
    if (bypassLayers.includes(id)) {
      return (
        prev.find((l) => l.id === id) ?? {
          ...def,
          decision: 'pending' as LayerDecision,
        }
      );
    }
    if (cutoff && i > cutoff.afterIndex) {
      return {
        ...def,
        ...blankDetail,
        decision: 'skip' as LayerDecision,
        reason: skipReason(order[cutoff.afterIndex], data),
      };
    }

    return { ...def, ...deriveStageState(id, data, blockingStage) };
  });
};

export const checkResponseFromInputTooLarge = (
  latencyMs: number
): CheckResponse => ({
  request_id: '',
  decision: CheckCheckResponseDecision.block,
  reason: INPUT_TOO_LARGE_REASON,
  latency_ms: latencyMs,
});
