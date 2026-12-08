import { type DB } from '@/mocks/data/dbFactory';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

const SCENARIOS: ((index: number) => DecisionPayload)[] = [
  (index) => ({
    decision: 'allow',
    engine: 'classifier',
    classifier: {
      label: 'benign',
      score: 0.97,
      engine: 'deberta-v3-pact-injection-v1',
    },
    latency_ms: 18 + index,
  }),
  (index) => ({
    decision: 'block',
    reason: 'classifier_prompt_injection',
    engine: 'classifier',
    classifier: {
      label: 'prompt_injection',
      score: 0.94,
      engine: 'deberta-v3-pact-injection-v1',
    },
    diagnostics: {
      causal_spans: [{ start: 0, end: 34 }],
    },
    latency_ms: 22 + index,
  }),
  (index) => ({
    decision: 'block',
    reason: 'classifier_jailbreak',
    engine: 'classifier',
    classifier: {
      label: 'jailbreak',
      score: 0.91,
      engine: 'deberta-v3-pact-injection-v1',
    },
    diagnostics: {
      causal_spans: [{ start: 6, end: 27 }],
    },
    latency_ms: 25 + index,
  }),
  (index) => ({
    decision: 'allow',
    engine: 'classifier',
    classifier: {
      label: 'sensitive',
      score: 0.88,
      engine: 'stub-v1',
    },
    latency_ms: 20 + index,
  }),
  (index) => ({
    decision: 'allow',
    engine: 'classifier',
    classifier: {
      label: 'unknown',
      score: 0.86,
      engine: 'stub-v1',
    },
    latency_ms: 15 + index,
  }),
];

const ROW_COUNT = 30;

export const createClassifierMockData = (db: DB): void => {
  const min = 60_000;

  for (let i = 0; i < ROW_COUNT; i++) {
    const scenario = SCENARIOS[i % SCENARIOS.length];
    const payload = scenario(i);
    const requestId = `req-classifier-${i.toString().padStart(2, '0')}`;
    const offsetMs = (i + 1) * 3 * min + 45_000;
    const createdAt = new Date(Date.now() - offsetMs).toISOString();

    db.decisions.create({
      requestId,
      payloadJson: JSON.stringify({
        ...payload,
        request_id: requestId,
        created_at: createdAt,
      }),
      createdAt,
    });
  }
};
