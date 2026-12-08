import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from '@/mocks/server';
import { SWRTestProvider } from '@/mocks/swr_test_provider';
import { BENIGN_LABELS } from '@/src/__codegen__/schema/pact-decisions';
import {
  BENIGN_CLASSIFIER_LABELS,
  decisionSeverity,
  useDashboardPipelineStats,
} from '@/src/app/dashboard/domain/dashboard_pipeline_stats';

describe('useDashboardPipelineStats - audit:stats 403 gate', () => {
  it('exposes statsForbidden=true and empty stats on a 403, without touching the live decisions query', async () => {
    server.use(
      http.get('*/v1/audit/stats', () =>
        HttpResponse.json(
          { error: 'insufficient permissions' },
          { status: 403 }
        )
      )
    );

    const { result } = renderHook(() => useDashboardPipelineStats(false), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.statsForbidden).toBe(true));

    expect(result.current.streamError).toBe(false);
    expect(result.current.statsError).toBe(false);
    expect(result.current.stats.total).toBe(0);
  });

  it('exposes statsForbidden=true when the 403 body is text/plain (real gateway shape)', async () => {
    server.use(
      http.get(
        '*/v1/audit/stats',
        () =>
          new HttpResponse('missing required permission\n', {
            status: 403,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
      )
    );

    const { result } = renderHook(() => useDashboardPipelineStats(false), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.statsForbidden).toBe(true));

    expect(result.current.streamError).toBe(false);
    expect(result.current.statsError).toBe(false);
    expect(result.current.stats.total).toBe(0);
  });

  it('never issues another /v1/audit/stats request once forbidden is seen', async () => {
    let requestCount = 0;
    server.use(
      http.get('*/v1/audit/stats', () => {
        requestCount++;

        return HttpResponse.json(
          { error: 'insufficient permissions' },
          { status: 403 }
        );
      })
    );

    const { result } = renderHook(() => useDashboardPipelineStats(false), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.statsForbidden).toBe(true));
    expect(requestCount).toBe(1);

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(requestCount).toBe(1);
  });

  it('reports statsForbidden=false on 200', async () => {
    const { result } = renderHook(() => useDashboardPipelineStats(false), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.statsForbidden).toBe(false);
    expect(result.current.streamError).toBe(false);
    expect(result.current.statsError).toBe(false);
  });
});

describe('useDashboardPipelineStats - non-403 failure surfacing', () => {
  it('exposes statsError=true and empty stats on a 401, without touching the live decisions query', async () => {
    server.use(
      http.get('*/v1/audit/stats', () =>
        HttpResponse.json({ error: 'unauthorized' }, { status: 401 })
      )
    );

    const { result } = renderHook(() => useDashboardPipelineStats(false), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.statsError).toBe(true));

    expect(result.current.statsForbidden).toBe(false);
    expect(result.current.streamError).toBe(false);
    expect(result.current.stats.total).toBe(0);
  });
});

describe('BENIGN_CLASSIFIER_LABELS', () => {
  it('matches the vendored pact-contracts benign-label contract exactly', () => {
    expect(BENIGN_CLASSIFIER_LABELS).toEqual(
      new Set(BENIGN_LABELS.map((label) => label.toLowerCase()))
    );
  });

  it('normalizes the derived set to lowercase, ready for case-insensitive lookup', () => {
    for (const label of BENIGN_LABELS) {
      expect(BENIGN_CLASSIFIER_LABELS.has(label.toLowerCase())).toBe(true);
    }
  });

  it('does not vendor the empty-label rule as a set entry', () => {
    expect(BENIGN_CLASSIFIER_LABELS.has('')).toBe(false);
  });

  it('treats an absent classifier.label as clean, not flagged', () => {
    expect(decisionSeverity({ decision: 'allow' })).toBe('clean');
  });

  it('treats a benign classifier.label (any case) as clean, not flagged', () => {
    expect(
      decisionSeverity({ decision: 'allow', classifier: { label: 'BENIGN' } })
    ).toBe('clean');
  });

  it('treats a non-benign classifier.label as flagged', () => {
    expect(
      decisionSeverity({
        decision: 'allow',
        classifier: { label: 'injection' },
      })
    ).toBe('flagged');
  });
});

describe('decisionSeverity - canceled', () => {
  it('buckets a canceled decision on its own, never as clean or blocked', () => {
    expect(decisionSeverity({ decision: 'canceled' })).toBe('canceled');
  });
});
