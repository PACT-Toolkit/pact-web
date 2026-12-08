import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from '@/mocks/server';
import { SWRTestProvider } from '@/mocks/swr_test_provider';
import { useGatewayConfig } from '@/src/app/gateway/domain/use_gateway_config';
import { MSW_PACT_BASE } from '@/src/framework/msw';

describe('useGatewayConfig', () => {
  it('reflects the mock-mode default: sandbox and diagnostics enabled', async () => {
    const { result } = renderHook(() => useGatewayConfig(), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.config?.sandboxEnabled).toBe(true);
    expect(result.current.config?.diagnosticsEnabled).toBe(true);
  });

  it('surfaces sandboxEnabled=false / diagnosticsEnabled=false when the gateway build reports them disabled', async () => {
    server.use(
      http.get(`${MSW_PACT_BASE}/gateway/v1/config`, () =>
        HttpResponse.json({
          classifierEnforceMode: 'enforce',
          vectorEnforceMode: 'enforce',
          consensusThreshold: 0.55,
          sandboxEnabled: false,
          sandboxIsolation: 'none',
          sandboxRuntimeWrapped: false,
          diagnosticsEnabled: false,
          spotlightFormat: 'delim',
          requestTimeoutSeconds: 30,
        })
      )
    );

    const { result } = renderHook(() => useGatewayConfig(), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.config?.sandboxEnabled).toBe(false);
    expect(result.current.config?.diagnosticsEnabled).toBe(false);
  });

  it('surfaces a request failure as an error rather than an empty config', async () => {
    server.use(
      http.get(`${MSW_PACT_BASE}/gateway/v1/config`, () =>
        HttpResponse.json('unauthorized', { status: 401 })
      )
    );

    const { result } = renderHook(() => useGatewayConfig(), {
      wrapper: SWRTestProvider,
    });

    await waitFor(() => expect(result.current.error).toBeInstanceOf(Error));
    expect(result.current.config).toBeUndefined();
  });
});
