import { useMemo, useState } from 'react';

export type Pagination = {
  page: number;
  totalPages: number;
  totalCount: number;
  rangeStart: number;
  rangeEnd: number;
  canPrev: boolean;
  canNext: boolean;
  goPrev: () => void;
  goNext: () => void;
};

export type LocalPagination<T> = Pagination & { pageItems: T[] };

export const useLocalPagination = <T>(
  items: readonly T[],
  pageSize: number
): LocalPagination<T> => {
  const [rawPage, setRawPage] = useState(0);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(rawPage, totalPages - 1);

  const pageItems = useMemo(
    () => items.slice(page * pageSize, (page + 1) * pageSize),
    [items, page, pageSize]
  );

  return {
    page,
    totalPages,
    totalCount: items.length,
    rangeStart: page * pageSize + 1,
    rangeEnd: Math.min(items.length, (page + 1) * pageSize),
    canPrev: page > 0,
    canNext: page + 1 < totalPages,
    goPrev: () => setRawPage(Math.max(0, page - 1)),
    goNext: () => setRawPage(page + 1),
    pageItems,
  };
};
