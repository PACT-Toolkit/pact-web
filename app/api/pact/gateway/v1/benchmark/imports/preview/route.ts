import { type NextRequest } from 'next/server';

import { proxyToGateway } from '@/src/lib/proxy/proxy_to_gateway';

export const GET = (req: NextRequest) =>
  proxyToGateway(req, { upstreamPath: '/v1/benchmark/imports/preview' });
