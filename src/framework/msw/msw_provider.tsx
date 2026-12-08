'use client';

import { useEffect } from 'react';

import { isMock } from '@/src/framework/helpers/environment';
import { installFetchGate } from '@/src/framework/msw/msw_fetch_gate';

installFetchGate();

export const MSWProvider = () => {
  useEffect(() => {
    if (isMock()) {
      import('@/mocks').then(({ init }) => init());
    }
  }, []);

  return null;
};
