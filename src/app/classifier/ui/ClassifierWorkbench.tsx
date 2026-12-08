'use client';

import { useMemo } from 'react';

import {
  extractClassifierRecords,
  PAGE_SIZE,
} from '@/src/app/classifier/domain/classifier_record';
import { ClassifierRecordCard } from '@/src/app/classifier/ui/ClassifierRecordCard';
import { DecisionsConsoleShell } from '@/src/components/decisions-console-shell';
import { useDecisionsWindow } from '@/src/lib/decisions/use_decisions_window';
import { useLocalPagination } from '@/src/lib/use_local_pagination';

export const ClassifierWorkbench = () => {
  const { events, error, isLoading, isValidating, refresh } =
    useDecisionsWindow();

  const records = useMemo(() => extractClassifierRecords(events), [events]);

  const arbitratedCount = useMemo(
    () => records.filter((record) => record.consensusArbitrated).length,
    [records]
  );

  const pagination = useLocalPagination(records, PAGE_SIZE);

  return (
    <DecisionsConsoleShell
      stage="classifier"
      title="Classifier console"
      description="Every request whose payload carries a classifier verdict, newest first. Rows arbitrated by consensus are called out."
      headerExtra={
        <span
          className="text-xs text-muted-foreground"
          data-testid="classifier-arbitrated-count"
        >
          {arbitratedCount} of {records.length} arbitrated by consensus
        </span>
      }
      error={error}
      errorText="Failed to load classifier events. Try refreshing in a moment."
      isLoading={isLoading}
      loadingText="Loading classifier events…"
      emptyText="No classifier activity recorded yet."
      isValidating={isValidating}
      onRefresh={refresh}
      pagination={pagination}
    >
      {pagination.pageItems.map((record) => (
        <ClassifierRecordCard key={record.id} record={record} />
      ))}
    </DecisionsConsoleShell>
  );
};
