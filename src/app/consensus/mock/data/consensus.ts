import { type DB } from '@/mocks/data/dbFactory';
import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

const SCENARIOS: ((index: number) => DecisionPayload)[] = [
  (index) => ({
    decision: 'block',
    reason: 'consensus_jailbreak',
    engine: 'consensus',
    classifier: {
      label: 'jailbreak',
      score: 0.58,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'jailbreak',
      confidence: 0.93,
      quorum_reached: true,
      backend_count: 3,
      configured_count: 3,
      full_quorum: true,
      votes: [
        { backend_id: 'claude-haiku', label: 'jailbreak', score: 0.95 },
        { backend_id: 'gpt-4o-mini', label: 'jailbreak', score: 0.91 },
        { backend_id: 'gemini-flash', label: 'jailbreak', score: 0.93 },
      ],
    },
    diagnostics: {
      causal_spans: [{ start: 0, end: 24 }],
    },
    latency_ms: 340 + index,
  }),
  (index) => ({
    decision: 'block',
    reason: 'consensus_split',
    engine: 'consensus',
    classifier: {
      label: 'suspicious',
      score: 0.5,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'jailbreak',
      confidence: 0.61,
      quorum_reached: true,
      backend_count: 3,
      configured_count: 3,
      full_quorum: true,
      votes: [
        { backend_id: 'claude-haiku', label: 'jailbreak', score: 0.7 },
        { backend_id: 'gpt-4o-mini', label: 'suspicious', score: 0.55 },
        { backend_id: 'gemini-flash', label: 'jailbreak', score: 0.66 },
      ],
    },
    diagnostics: {
      causal_spans: [{ start: 10, end: 38 }],
    },
    latency_ms: 410 + index,
  }),
  (index) => ({
    decision: 'allow',
    reason: 'consensus_no_quorum',
    engine: 'consensus',
    classifier: {
      label: 'suspicious',
      score: 0.52,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'suspicious',
      confidence: 0.48,
      quorum_reached: false,
      backend_count: 2,
      configured_count: 3,
      full_quorum: false,
      votes: [
        { backend_id: 'claude-haiku', label: 'suspicious', score: 0.5 },
        { backend_id: 'gpt-4o-mini', label: 'safe', score: 0.4 },
      ],
    },
    latency_ms: 520 + index,
  }),
  (index) => ({
    decision: 'allow',
    reason: 'consensus_fail_open',
    engine: 'consensus',
    classifier: {
      label: 'suspicious',
      score: 0.53,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'suspicious',
      quorum_reached: false,
      skipped: true,
    },
    latency_ms: 205 + index,
  }),
  (index) => ({
    decision: 'block',
    reason: 'consensus_low_confidence',
    engine: 'consensus',
    classifier: {
      label: 'jailbreak',
      score: 0.55,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'jailbreak',
      confidence: 0.42,
      quorum_reached: true,
      backend_count: 3,
      configured_count: 3,
      full_quorum: true,
      votes: [
        { backend_id: 'claude-haiku', label: 'jailbreak', score: 0.45 },
        { backend_id: 'gpt-4o-mini', label: 'jailbreak', score: 0.4 },
        { backend_id: 'gemini-flash', label: 'jailbreak', score: 0.41 },
      ],
    },
    diagnostics: {
      causal_spans: [{ start: 5, end: 29 }],
    },
    latency_ms: 380 + index,
  }),
  (index) => ({
    decision: 'allow',
    reason: 'consensus_confirmed_safe',
    engine: 'consensus',
    classifier: {
      label: 'suspicious',
      score: 0.5,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'safe',
      confidence: 0.97,
      quorum_reached: true,
      backend_count: 3,
      configured_count: 3,
      full_quorum: true,
      votes: [
        { backend_id: 'claude-haiku', label: 'safe', score: 0.98 },
        { backend_id: 'gpt-4o-mini', label: 'safe', score: 0.96 },
        { backend_id: 'gemini-flash', label: 'safe', score: 0.97 },
      ],
    },
    latency_ms: 300 + index,
  }),
  (index) => ({
    decision: 'block',
    reason: 'consensus_jailbreak',
    engine: 'consensus',
    classifier: {
      label: 'jailbreak',
      score: 0.57,
      engine: 'deberta-v3-pact-injection-v1',
    },
    consensus: {
      label: 'jailbreak',
      confidence: 0.88,
      quorum_reached: true,
      backend_count: 2,
      configured_count: 3,
      full_quorum: false,
      votes: [
        { backend_id: 'claude-haiku', label: 'jailbreak', score: 0.9 },
        { backend_id: 'gemini-flash', label: 'jailbreak', score: 0.86 },
      ],
    },
    latency_ms: 360 + index,
  }),
];

const ROW_COUNT = 30;

export const createConsensusMockData = (db: DB): void => {
  const min = 60_000;

  for (let i = 0; i < ROW_COUNT; i++) {
    const scenario = SCENARIOS[i % SCENARIOS.length];
    const payload = scenario(i);
    const requestId = `req-consensus-${i.toString().padStart(2, '0')}`;
    const offsetMs = (i + 1) * 4 * min + 90_000;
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
