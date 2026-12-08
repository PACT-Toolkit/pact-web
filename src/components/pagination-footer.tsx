'use client';

import { Button } from '@/src/components/ui/button';
import { type Pagination } from '@/src/lib/use_local_pagination';

type PaginationFooterProps = {
  pagination: Pagination;
  busy?: boolean;
  testIdPrefix: string;
  emptyText?: string;
};

export const PaginationFooter = ({
  pagination,
  busy = false,
  testIdPrefix,
  emptyText,
}: PaginationFooterProps) => (
  <div className="flex items-center justify-between text-sm text-muted-foreground">
    <span data-testid={`${testIdPrefix}-page-info`}>
      {pagination.totalCount > 0
        ? `Showing ${pagination.rangeStart}-${pagination.rangeEnd} of ${pagination.totalCount}`
        : emptyText}
    </span>
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={!pagination.canPrev || busy}
        onClick={pagination.goPrev}
        data-testid={`${testIdPrefix}-page-prev`}
      >
        Previous
      </Button>
      <span>
        Page {pagination.page + 1} of {pagination.totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={!pagination.canNext || busy}
        onClick={pagination.goNext}
        data-testid={`${testIdPrefix}-page-next`}
      >
        Next
      </Button>
    </div>
  </div>
);
