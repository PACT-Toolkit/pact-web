import { isMock } from '@/src/framework/helpers/environment';

const needsGate = typeof window !== 'undefined' && isMock();

let resolveReady: (() => void) | undefined;

export const mswReady: Promise<void> = needsGate
  ? new Promise<void>((resolve) => {
      resolveReady = resolve;
    })
  : Promise.resolve();

export function signalMswReady(): void {
  resolveReady?.();
}
