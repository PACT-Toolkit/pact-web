import { type NextRequest } from 'next/server';

import { proxyToGateway } from '@/src/lib/proxy/proxy_to_gateway';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  return proxyToGateway(req, {
    upstreamPath: `/v1/benchmark/jobs/${encodeURIComponent(id)}`,
  });
}
