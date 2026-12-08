import { http, HttpResponse, type RequestHandler } from 'msw';
import { v4 as uuidv4 } from 'uuid';

import { db } from '@/mocks/data/dbFactory';
import {
  type BoundaryInputTooLargeResponse,
  type CheckExternalRef,
  type CheckSpotlightChunk,
} from '@/src/__codegen__/rest/check';
import {
  computeCausalSpans,
  runSandboxProbe,
  runSpotlightProbe,
  sandboxBlocked,
} from '@/src/app/gateway/mock/data/gateway';
import { runRedactor } from '@/src/app/redactor/mock/data/redactor';
import { CLASSIFIER_SATURATED_REASON } from '@/src/framework/decisions/classifier_saturation';
import { INPUT_TOO_LARGE_REASON } from '@/src/framework/decisions/input_too_large';
import { MSW_PACT_BASE } from '@/src/framework/msw';

import {
  CEL_RULE_ID,
  CEL_RULE_NAME,
  CLASSIFIER_SATURATED_MESSAGE,
  CLASSIFIER_SATURATED_RETRY_AFTER_SECONDS,
  GATEWAY_MAX_INPUT_BYTES,
  auditEngineOf,
  celMatchPattern,
  exceedsClassifierCeiling,
  exceedsGatewayInputCeiling,
  filterMatchPattern,
  runCelRules,
  runClassifier,
  runConsensus,
  runFilter,
  triggersClassifierSaturation,
} from '../data/test_lab';

const TEST_LAB_RUN_DECISION_VALUES = new Set(['allow', 'block']);
const TEST_LAB_RUN_STATUS_VALUES = new Set(['ok', 'error']);

const validateSaveTestLabRunBody = (
  body: Record<string, unknown>
): string | undefined => {
  if (!body.content) {
    return 'content is required';
  }
  const status = (body.status as string) || 'ok';
  if (!TEST_LAB_RUN_STATUS_VALUES.has(status)) {
    return 'invalid request';
  }
  if (status === 'error') return undefined;

  if (!body.decision) {
    return 'content and decision are required';
  }
  if (!TEST_LAB_RUN_DECISION_VALUES.has(body.decision as string)) {
    return 'invalid request';
  }

  return undefined;
};

const validateSaveCorpusBody = (
  body: Record<string, unknown>
): string | undefined => (body.content ? undefined : 'content is required');

export const handlers: RequestHandler[] = [
  http.get(`${MSW_PACT_BASE}/benchmark/v1/corpus/examples`, () =>
    HttpResponse.json(db.attackExamples.getAll())
  ),

  http.post(`${MSW_PACT_BASE}/gateway/v1/check`, async ({ request }) => {
    const body = (await request.json()) as {
      content?: string;
      kind?: string;
      traffic_source?: string;
      _bypass_layers?: string[];
      external_refs?: CheckExternalRef[];
      spotlight_chunks?: CheckSpotlightChunk[];
    };
    const content = body.content ?? '';
    const bypass = body._bypass_layers ?? [];

    const trafficSource = body.traffic_source;
    if (trafficSource && !/^[a-z0-9_-]{1,32}$/.test(trafficSource)) {
      return HttpResponse.json(
        { error: 'traffic_source: must match ^[a-z0-9_-]{1,32}$' },
        { status: 400 }
      );
    }

    await new Promise((r) => setTimeout(r, 120 + Math.random() * 80));

    if (exceedsGatewayInputCeiling(content)) {
      const requestId = `req-test-${uuidv4().slice(0, 6)}`;
      const createdAt = new Date().toISOString();
      db.decisions.create({
        requestId,
        createdAt,
        payloadJson: JSON.stringify({
          request_id: requestId,
          decision: 'block',
          reason: INPUT_TOO_LARGE_REASON,
          ...(trafficSource ? { traffic_source: trafficSource } : {}),
          latency_ms: 0,
          created_at: createdAt,
        }),
      });

      return HttpResponse.json(
        {
          code: INPUT_TOO_LARGE_REASON,
          error: 'input exceeds the gateway size limit',
          max_input_bytes: GATEWAY_MAX_INPUT_BYTES,
        } satisfies BoundaryInputTooLargeResponse,
        { status: 413 }
      );
    }

    const gatewayConfig = db.gatewayConfig.findFirst(() => true)!;
    const vectorEnforcing = gatewayConfig.vectorEnforceMode === 'enforce';
    const classifierEnforcing =
      gatewayConfig.classifierEnforceMode === 'enforce';
    const consensusInline = gatewayConfig.consensusMode === 'inline';
    const consensusThreshold = gatewayConfig.consensusThreshold ?? 0.55;

    let blocked = false;
    let reason: string | undefined;

    const filterBypassed = bypass.includes('filter');
    const filterResult = filterBypassed
      ? undefined
      : runFilter(content, body.kind);
    const filterShadow =
      filterResult?.verdict === 'suspicious' && !vectorEnforcing;
    if (filterResult?.verdict === 'hostile') {
      blocked = true;
      reason = 'filter_hostile';
    } else if (filterResult?.verdict === 'suspicious' && vectorEnforcing) {
      blocked = true;
      reason = 'filter_suspicious_enforced';
    }

    if (!blocked && exceedsClassifierCeiling(content)) {
      blocked = true;
      reason = 'classifier_input_too_large';
    }
    if (!blocked && triggersClassifierSaturation(content)) {
      blocked = true;
      reason = CLASSIFIER_SATURATED_REASON;
    }
    const classifierResult = !blocked ? runClassifier(content) : undefined;
    let consensusRan = false;
    if (!blocked && classifierResult?.label === 'sensitive') {
      const highConfidence = classifierResult.score >= consensusThreshold;
      if (highConfidence) {
        if (classifierEnforcing) {
          blocked = true;
          reason = 'classifier_enforced';
        }
      } else if (consensusInline) {
        consensusRan = true;
        const { malicious } = runConsensus(content);
        if (classifierEnforcing && malicious) {
          blocked = true;
          reason = 'consensus_enforced';
        }
      }
    }

    const externalRefsResult = !blocked
      ? runSandboxProbe(
          body.external_refs,
          Boolean(gatewayConfig.sandboxEnabled)
        )
      : undefined;
    if (!blocked && sandboxBlocked(externalRefsResult)) {
      blocked = true;
      reason = 'external_ref_hostile';
    }

    const redactorResult = !blocked ? runRedactor(content) : undefined;

    const celFired = !blocked && runCelRules(content);
    if (celFired) {
      blocked = true;
      reason = 'cel_rule_fired';
    }

    const decision = blocked ? 'block' : 'allow';
    const engine = auditEngineOf({
      decision,
      reason,
      classifierLabel: classifierResult?.label,
      redactorVerdict: redactorResult?.verdict,
    });

    const diagnosticsResult = computeCausalSpans(
      content,
      reason === 'filter_hostile'
        ? filterMatchPattern(content)
        : reason === 'cel_rule_fired'
          ? celMatchPattern(content)
          : undefined,
      Boolean(gatewayConfig.diagnosticsEnabled),
      decision === 'block'
    );

    const spotlightResult =
      decision === 'allow'
        ? runSpotlightProbe(
            body.spotlight_chunks,
            gatewayConfig.spotlightFormat ?? 'delim'
          )
        : undefined;

    const requestId = `req-test-${uuidv4().slice(0, 6)}`;
    const latencyMs = Math.floor(3 + Math.random() * 8);
    const createdAt = new Date().toISOString();

    db.decisions.create({
      requestId,
      createdAt,
      payloadJson: JSON.stringify({
        request_id: requestId,
        decision,
        reason,
        engine,
        ...(trafficSource ? { traffic_source: trafficSource } : {}),
        filter:
          filterResult &&
          (filterResult.verdict !== 'safe' || filterResult.ruleId)
            ? {
                verdict: filterResult.verdict,
                rule_id: filterResult.ruleId,
                shadow: filterShadow,
              }
            : undefined,
        classifier: classifierResult
          ? { label: classifierResult.label, score: classifierResult.score }
          : undefined,
        redactor: redactorResult,
        cel: celFired
          ? {
              rule_id: CEL_RULE_ID,
              rule_name: CEL_RULE_NAME,
              outcome: 'block',
              fired_count: 1,
            }
          : undefined,
        diagnostics: diagnosticsResult
          ? { causal_spans: diagnosticsResult }
          : undefined,
        latency_ms: latencyMs,
        created_at: createdAt,
      }),
    });

    if (reason === CLASSIFIER_SATURATED_REASON) {
      return HttpResponse.json(
        { code: reason, error: CLASSIFIER_SATURATED_MESSAGE },
        {
          status: 429,
          headers: {
            'Retry-After': String(CLASSIFIER_SATURATED_RETRY_AFTER_SECONDS),
          },
        }
      );
    }

    return HttpResponse.json({
      request_id: requestId,
      decision,
      reason,
      filter_rule_id:
        reason === 'filter_hostile' || reason === 'filter_suspicious_enforced'
          ? filterResult!.ruleId
          : undefined,
      filter:
        filterResult && (filterResult.verdict !== 'safe' || filterResult.ruleId)
          ? {
              verdict: filterResult.verdict,
              rule_id: filterResult.ruleId,
              shadow: filterShadow,
              duration_ms: 1 + Math.random() * 4,
            }
          : undefined,
      classifier: classifierResult
        ? {
            label: classifierResult.label,
            score: classifierResult.score,
            duration_ms: 12 + Math.random() * 22,
          }
        : undefined,
      consensus: consensusRan
        ? { duration_ms: 30 + Math.random() * 60 }
        : undefined,
      redactor: redactorResult
        ? { ...redactorResult, duration_ms: 0.2 + Math.random() * 0.6 }
        : undefined,
      external_refs: externalRefsResult,
      spotlight: spotlightResult,
      diagnostics: diagnosticsResult
        ? { causal_spans: diagnosticsResult }
        : undefined,
      latency_ms: latencyMs,
    });
  }),

  http.post(
    `${MSW_PACT_BASE}/gateway/v1/benchmark/corpus`,
    async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      const validationError = validateSaveCorpusBody(body);
      if (validationError) {
        return HttpResponse.json(validationError, { status: 400 });
      }

      await new Promise((r) => setTimeout(r, 60));

      return HttpResponse.json(
        { id: uuidv4(), status: 'created' },
        { status: 201 }
      );
    }
  ),

  http.get(
    `${MSW_PACT_BASE}/gateway/v1/benchmark/testlab/runs`,
    ({ request }) => {
      const url = new URL(request.url);
      const limit = parseInt(url.searchParams.get('limit') ?? '50', 10);
      const offset = parseInt(url.searchParams.get('offset') ?? '0', 10);
      const all = [...db.testLabRuns.getAll()].reverse();
      const page = all.slice(offset, offset + limit);

      return HttpResponse.json({ runs: page, total: all.length });
    }
  ),

  http.post(
    `${MSW_PACT_BASE}/gateway/v1/benchmark/testlab/runs`,
    async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      const validationError = validateSaveTestLabRunBody(body);
      if (validationError) {
        return HttpResponse.json(validationError, { status: 400 });
      }

      const status = ((body.status as string) || 'ok') as 'ok' | 'error';
      const run = db.testLabRuns.create({
        id: uuidv4(),
        content: String(body.content),
        attack_type: String(body.attack_type ?? 'custom'),
        status,
        decision:
          status === 'error' ? '' : (body.decision as 'allow' | 'block'),
        error: String(body.error ?? ''),
        reason: String(body.reason ?? ''),
        filter_rule_id: String(body.filter_rule_id ?? ''),
        latency_ms: Number(body.latency_ms ?? 0),
        request_id: String(body.request_id ?? ''),
        created_at: Math.floor(Date.now() / 1000),
      });

      return HttpResponse.json({ id: run.id }, { status: 201 });
    }
  ),
];
