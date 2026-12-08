import { isMock } from '@/src/framework/helpers/environment';
import { mswReady } from '@/src/framework/msw/msw_ready';

let installed = false;

export function installFetchGate(): void {
  if (installed || typeof window === 'undefined' || !isMock()) return;
  installed = true;

  const realFetch = window.fetch.bind(window);
  window.fetch = async (...args: Parameters<typeof fetch>) => {
    await mswReady;

    return realFetch(...args);
  };
}
