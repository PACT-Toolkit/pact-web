import { type NextRequest, NextResponse } from 'next/server';

import { proxyToGateway } from '@/src/lib/proxy/proxy_to_gateway';

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(req: NextRequest, { params }: RouteContext) {
  const { path } = await params;

  if (path[0] !== 'gateway') {
    return NextResponse.json(
      { error: 'unknown /api/pact/* surface' },
      { status: 404 }
    );
  }

  return proxyToGateway(req, {
    upstreamPath: `/${path.slice(1).join('/')}`,
  });
}

export const GET = (req: NextRequest, ctx: RouteContext) => proxy(req, ctx);
export const POST = (req: NextRequest, ctx: RouteContext) => proxy(req, ctx);
export const PUT = (req: NextRequest, ctx: RouteContext) => proxy(req, ctx);
export const PATCH = (req: NextRequest, ctx: RouteContext) => proxy(req, ctx);
export const DELETE = (req: NextRequest, ctx: RouteContext) => proxy(req, ctx);
