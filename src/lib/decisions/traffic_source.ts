import { type DecisionPayload } from '@/src/lib/decisions/decision_payload';

export const TRAFFIC_SOURCE_TEST_LAB = 'test_lab';
export const TRAFFIC_SOURCE_BENCHMARK = 'benchmark';

export type TrafficBucket = 'client' | 'test_lab' | 'benchmark' | 'other';

export const TRAFFIC_BUCKET_LABELS: Record<TrafficBucket, string> = {
  client: 'Client app',
  test_lab: 'Test Lab',
  benchmark: 'Benchmark',
  other: 'Other synthetic',
};

export const decisionTrafficBucket = (dp: DecisionPayload): TrafficBucket => {
  const source = dp.traffic_source;
  if (!source) return 'client';
  if (source === TRAFFIC_SOURCE_TEST_LAB) return 'test_lab';
  if (source === TRAFFIC_SOURCE_BENCHMARK) return 'benchmark';

  return 'other';
};
