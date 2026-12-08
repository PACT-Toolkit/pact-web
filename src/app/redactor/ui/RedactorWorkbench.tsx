'use client';

import { useMemo } from 'react';

import {
  extractRedactorRecords,
  PAGE_SIZE,
} from '@/src/app/redactor/domain/redactor_record';
import { RedactorRecordCard } from '@/src/app/redactor/ui/RedactorRecordCard';
import { DecisionsConsoleShell } from '@/src/components/decisions-console-shell';
import { useDecisionsWindow } from '@/src/lib/decisions/use_decisions_window';
import { useLocalPagination } from '@/src/lib/use_local_pagination';

export const RedactorWorkbench = () => {
  const { events, error, isLoading, isValidating, refresh } =
    useDecisionsWindow();

  const records = useMemo(() => extractRedactorRecords(events), [events]);

  const redactedCount = useMemo(
    () =>
      records.filter((record) => record.redactor.verdict === 'redacted').length,
    [records]
  );

  const pagination = useLocalPagination(records, PAGE_SIZE);

  return (
    <DecisionsConsoleShell
      stage="redactor"
      title="Redactor console"
      description="Every request whose payload carries a redactor verdict, newest first. Redacted rows list the PII spans the stage removed."
      headerExtra={
        <span
          className="text-xs text-muted-foreground"
          data-testid="redactor-redacted-count"
        >
          {redactedCount} of {records.length} redacted
        </span>
      }
      error={error}
      errorText="Failed to load redactor events. Try refreshing in a moment."
      isLoading={isLoading}
      loadingText="Loading redactor events…"
      emptyText="No redactor activity recorded yet."
      isValidating={isValidating}
      onRefresh={refresh}
      pagination={pagination}
    >
      {pagination.pageItems.map((record) => (
        <RedactorRecordCard key={record.id} record={record} />
      ))}
    </DecisionsConsoleShell>
  );
};
