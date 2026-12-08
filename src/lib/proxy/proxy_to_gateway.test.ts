import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { proxyToGateway } from './proxy_to_gateway';

const makeRequest = (headers: Record<string, string> = {}) =>
  new NextRequest('http://localhost:3000/v1/account/profile', {
    method: 'GET',
    headers,
  });

describe('proxyToGateway', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('PACT_GATEWAY_URL', 'http://gateway.test');
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('appends the right-most inbound X-Forwarded-For hop to the outbound header', async () => {
    await proxyToGateway(
      makeRequest({ 'x-forwarded-for': '203.0.113.5, 70.41.3.18' }),
      { upstreamPath: '/v1/account/profile' }
    );

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('x-forwarded-for')).toBe(
      '70.41.3.18'
    );
  });

  it('falls back to X-Real-IP when the inbound request has no X-Forwarded-For', async () => {
    await proxyToGateway(makeRequest({ 'x-real-ip': '198.51.100.9' }), {
      upstreamPath: '/v1/account/profile',
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get('x-forwarded-for')).toBe(
      '198.51.100.9'
    );
  });

  it('sends no X-Forwarded-For header when the inbound request has neither header', async () => {
    await proxyToGateway(makeRequest(), {
      upstreamPath: '/v1/account/profile',
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).has('x-forwarded-for')).toBe(false);
  });

  it('attaches Authorization and X-Pact-Refresh-Token from the session and refresh cookies', async () => {
    await proxyToGateway(
      makeRequest({
        cookie: 'pact_session=sess-1; pact_refresh_token=ref-1',
      }),
      { upstreamPath: '/v1/account/profile' }
    );

    const [, init] = fetchMock.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe('Bearer sess-1');
    expect(headers.get('x-pact-refresh-token')).toBe('ref-1');
  });

  it('does not attach X-Pact-Refresh-Token when there is no refresh cookie', async () => {
    await proxyToGateway(makeRequest({ cookie: 'pact_session=sess-1' }), {
      upstreamPath: '/v1/account/profile',
    });

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).has('x-pact-refresh-token')).toBe(false);
  });

  it('rotates both cookies from the gateway rotated-session response headers', async () => {
    const futureUnix = Math.floor(Date.now() / 1000) + 3600;
    fetchMock.mockResolvedValueOnce(
      new Response(null, {
        status: 204,
        headers: {
          'x-pact-new-session-token': 'sess-2',
          'x-pact-new-refresh-token': 'ref-2',
          'x-pact-new-expires-at-unix': String(futureUnix),
        },
      })
    );

    const res = await proxyToGateway(
      makeRequest({
        cookie: 'pact_session=sess-1; pact_refresh_token=ref-1',
      }),
      { upstreamPath: '/v1/account/profile' }
    );

    expect(res.cookies.get('pact_session')?.value).toBe('sess-2');
    expect(res.cookies.get('pact_refresh_token')?.value).toBe('ref-2');
  });

  it('single-flights the refresh across concurrent requests sharing the same session cookie', async () => {
    let resolveUpstream: (value: Response) => void = () => {};
    const upstreamPromise = new Promise<Response>((resolve) => {
      resolveUpstream = resolve;
    });
    fetchMock.mockImplementation(() => upstreamPromise);

    const cookieHeader = {
      cookie: 'pact_session=sess-1; pact_refresh_token=ref-1',
    };
    const p1 = proxyToGateway(makeRequest(cookieHeader), {
      upstreamPath: '/v1/account/profile',
    });
    const p2 = proxyToGateway(makeRequest(cookieHeader), {
      upstreamPath: '/v1/files',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, leaderInit] = fetchMock.mock.calls[0];
    const [, followerInit] = fetchMock.mock.calls[1];
    expect(new Headers(leaderInit?.headers).get('x-pact-refresh-token')).toBe(
      'ref-1'
    );
    expect(new Headers(followerInit?.headers).has('x-pact-refresh-token')).toBe(
      false
    );

    const futureUnix = Math.floor(Date.now() / 1000) + 3600;
    resolveUpstream(
      new Response(null, {
        status: 204,
        headers: {
          'x-pact-new-session-token': 'sess-2',
          'x-pact-new-refresh-token': 'ref-2',
          'x-pact-new-expires-at-unix': String(futureUnix),
        },
      })
    );

    const [res1, res2] = await Promise.all([p1, p2]);
    expect(res1.cookies.get('pact_session')?.value).toBe('sess-2');
    expect(res1.cookies.get('pact_refresh_token')?.value).toBe('ref-2');
    expect(res2.cookies.get('pact_session')?.value).toBe('sess-2');
    expect(res2.cookies.get('pact_refresh_token')?.value).toBe('ref-2');
  });

  describe('follower 401 retry', () => {
    const cookieHeader = {
      cookie: 'pact_session=sess-1; pact_refresh_token=ref-1',
    };
    const futureUnix = Math.floor(Date.now() / 1000) + 3600;
    const rotationHeaders = {
      'x-pact-new-session-token': 'sess-2',
      'x-pact-new-refresh-token': 'ref-2',
      'x-pact-new-expires-at-unix': String(futureUnix),
    };

    it('retries a follower 401 with the rotated bearer once the leader rotates the session', async () => {
      const upstreamCalls: { resolve: (res: Response) => void }[] = [];
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            upstreamCalls.push({ resolve });
          })
      );

      const leader = proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/account/profile',
      });
      const follower = proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/files/',
      });

      expect(fetchMock).toHaveBeenCalledTimes(2);

      upstreamCalls[1].resolve(new Response(null, { status: 401 }));
      upstreamCalls[0].resolve(
        new Response(null, { status: 204, headers: rotationHeaders })
      );

      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
      const [, retryInit] = fetchMock.mock.calls[2];
      const retryHeaders = new Headers(retryInit?.headers);
      expect(retryHeaders.get('authorization')).toBe('Bearer sess-2');
      expect(retryHeaders.has('x-pact-refresh-token')).toBe(false);

      upstreamCalls[2].resolve(new Response(null, { status: 200 }));

      const [leaderRes, followerRes] = await Promise.all([leader, follower]);
      expect(leaderRes.status).toBe(204);
      expect(followerRes.status).toBe(200);
      expect(followerRes.cookies.get('pact_session')?.value).toBe('sess-2');
      expect(followerRes.cookies.get('pact_refresh_token')?.value).toBe(
        'ref-2'
      );
    });

    it('cancels the superseded first response body before retrying a follower 401', async () => {
      const upstreamCalls: { resolve: (res: Response) => void }[] = [];
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            upstreamCalls.push({ resolve });
          })
      );

      const leader = proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/account/profile',
      });
      const follower = proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/files/',
      });

      expect(fetchMock).toHaveBeenCalledTimes(2);

      const supersededResponse = new Response('{"error":"unauthorized"}', {
        status: 401,
      });
      const cancelSpy = vi.spyOn(supersededResponse.body!, 'cancel');
      upstreamCalls[1].resolve(supersededResponse);
      upstreamCalls[0].resolve(
        new Response(null, { status: 204, headers: rotationHeaders })
      );

      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
      expect(cancelSpy).toHaveBeenCalledTimes(1);

      upstreamCalls[2].resolve(new Response(null, { status: 200 }));
      await Promise.all([leader, follower]);
    });

    it('leaves a follower 401 as-is when the leader does not rotate the session', async () => {
      const upstreamCalls: { resolve: (res: Response) => void }[] = [];
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            upstreamCalls.push({ resolve });
          })
      );

      const leader = proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/account/profile',
      });
      const follower = proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/files/',
      });

      expect(fetchMock).toHaveBeenCalledTimes(2);

      upstreamCalls[1].resolve(new Response(null, { status: 401 }));
      upstreamCalls[0].resolve(new Response(null, { status: 401 }));

      const [leaderRes, followerRes] = await Promise.all([leader, follower]);
      expect(leaderRes.status).toBe(401);
      expect(followerRes.status).toBe(401);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('does not retry when the request itself is the leader and gets a 401', async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));

      const res = await proxyToGateway(makeRequest(cookieHeader), {
        upstreamPath: '/v1/account/profile',
      });

      expect(res.status).toBe(401);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('replays the request body on a follower retry (POST)', async () => {
      const upstreamCalls: { resolve: (res: Response) => void }[] = [];
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            upstreamCalls.push({ resolve });
          })
      );

      const bodyPayload = JSON.stringify({ name: 'test-rule' });
      const makePostRequest = () =>
        new NextRequest('http://localhost:3000/v1/rules', {
          method: 'POST',
          headers: { ...cookieHeader, 'content-type': 'application/json' },
          body: bodyPayload,
        });

      const leader = proxyToGateway(makePostRequest(), {
        upstreamPath: '/v1/rules',
      });
      const follower = proxyToGateway(makePostRequest(), {
        upstreamPath: '/v1/rules',
      });

      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

      upstreamCalls[1].resolve(new Response(null, { status: 401 }));
      upstreamCalls[0].resolve(
        new Response(null, { status: 201, headers: rotationHeaders })
      );

      await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
      const [, ownInit] = fetchMock.mock.calls[1];
      const [, retryInit] = fetchMock.mock.calls[2];
      const decode = (body: BodyInit | null | undefined) =>
        new TextDecoder().decode(body as ArrayBuffer);
      expect(decode(ownInit?.body)).toBe(bodyPayload);
      expect(decode(retryInit?.body)).toBe(bodyPayload);

      upstreamCalls[2].resolve(new Response(null, { status: 201 }));

      const [, followerRes] = await Promise.all([leader, follower]);
      expect(followerRes.status).toBe(201);
    });
  });
});
