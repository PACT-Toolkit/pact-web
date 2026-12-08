'use client';

import { RefreshCw } from 'lucide-react';

import { Button } from '@/src/components/ui/button';

type RefreshButtonProps = {
  onRefresh: () => void;
  busy?: boolean;
  testId?: string;
};

export const RefreshButton = ({
  onRefresh,
  busy = false,
  testId,
}: RefreshButtonProps) => (
  <Button
    variant="outline"
    size="sm"
    onClick={onRefresh}
    disabled={busy}
    data-testid={testId}
  >
    <RefreshCw
      className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`}
      aria-hidden
    />
    Refresh
  </Button>
);
