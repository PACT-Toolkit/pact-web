import { type ReactNode } from 'react';
import { SWRConfig } from 'swr';

export const SWRTestProvider = ({ children }: { children: ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
    {children}
  </SWRConfig>
);
