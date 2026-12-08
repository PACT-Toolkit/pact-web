import path from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@/': `${path.resolve(__dirname)}/`,
      'server-only': path.resolve(__dirname, 'src/test/server-only.stub.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    env: { TZ: 'Europe/Berlin' },
    setupFiles: ['./vitest.setup.ts'],
    testTimeout: 15_000,
    include: [
      '*.test.{ts,tsx}',
      'src/**/*.test.{ts,tsx}',
      'app/**/*.test.{ts,tsx}',
      'scripts/**/*.test.mjs',
    ],
  },
});
