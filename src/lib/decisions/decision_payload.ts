import {
  type PactDecisions,
  type CausalSpan,
  type CelDecision,
  type ClassifierDecision,
  type ComplianceDecision,
  type ConsensusDecision,
  type FilterDecision,
  type MatchedSpan,
  type ModelVote,
  type PolicyDecision,
  type RedactedSpan,
  type RedactorDecision,
} from '@/src/__codegen__/schema/pact-decisions';

export type {
  CausalSpan,
  CelDecision,
  ClassifierDecision,
  ComplianceDecision,
  ConsensusDecision,
  FilterDecision,
  MatchedSpan,
  ModelVote,
  PolicyDecision,
  RedactedSpan,
  RedactorDecision,
};

export type DecisionPayload = Partial<PactDecisions>;

export const parseDecisionPayload = (raw: string): DecisionPayload | null => {
  try {
    const p = JSON.parse(raw) as unknown;
    if (typeof p !== 'object' || p === null || Array.isArray(p)) return null;

    return p as DecisionPayload;
  } catch {
    return null;
  }
};
