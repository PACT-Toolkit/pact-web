import { isCommonAssetRequest } from 'msw';

import { signalMswReady } from '@/src/framework/msw/msw_ready';

let started: Promise<void> | undefined;

export function init(): Promise<void> {
  started ??= startWorker();

  return started;
}

async function startWorker() {
  if (typeof window === 'undefined') return;

  try {
    const { worker } = await import('./browser');
    await worker.start({
      onUnhandledRequest:
        process.env.NEXT_PUBLIC_MSW_DEBUG === 'true'
          ? (request, print) => {
              const pathname = new URL(request.url).pathname;
              if (
                pathname.startsWith('/_next/') ||
                isCommonAssetRequest(request)
              ) {
                return;
              }
              print.warning();
            }
          : 'bypass',
      quiet: process.env.NEXT_PUBLIC_MSW_DEBUG !== 'true',
      serviceWorker: { url: '/mockServiceWorker.js' },
    });
    if (process.env.NEXT_PUBLIC_MSW_DEBUG === 'true') {
      // @ts-expect-error -- exposing worker on window for MSW debug
      window.worker = worker;
    }
  } finally {
    signalMswReady();
  }
}
