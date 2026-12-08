import { type NextRequest } from 'next/server';

import { proxyToGateway } from '@/src/lib/proxy/proxy_to_gateway';

const proxy = (req: NextRequest) =>
  proxyToGateway(req, { upstreamPath: '/v1/rules' });

export const GET = proxy;
export const POST = proxy;
