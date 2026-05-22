import { useState, useMemo } from 'react';

interface UsePaginationResult<T> {
  page: number;
  setPage: (p: number) => void;
  totalPages: number;
  pageItems: T[];
}

export function usePagination<T>(
  items: T[],
  pageSize: number = 20,
): UsePaginationResult<T> {
  const [page, setPageRaw] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));

  const setPage = (p: number) => {
    setPageRaw(Math.max(1, Math.min(p, totalPages)));
  };

  // Reset to page 1 when items change significantly
  const clampedPage = Math.max(1, Math.min(page, totalPages));

  const pageItems = useMemo(() => {
    const start = (clampedPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, clampedPage, pageSize]);

  return { page: clampedPage, setPage, totalPages, pageItems };
}
