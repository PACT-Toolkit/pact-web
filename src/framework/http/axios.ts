import axios from 'axios';

import { mswReady } from '@/src/framework/msw/msw_ready';

export const httpClient = axios.create({
  headers: { 'Content-Type': 'application/json' },
});

httpClient.interceptors.request.use(async (config) => {
  await mswReady;

  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      typeof window !== 'undefined'
    ) {
      const returnTo = `${window.location.pathname}${window.location.search}`;
      const loginUrl = new URL('/login', window.location.origin);
      loginUrl.searchParams.set('return_to', returnTo);
      window.location.href = loginUrl.href;
    }

    return Promise.reject(error);
  }
);
