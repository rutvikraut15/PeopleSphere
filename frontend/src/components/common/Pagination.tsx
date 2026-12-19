import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onSizeChange?: (nextSize: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
}) => {
  if (totalElements === 0) return null;

  const start = page * size + 1;
  const end = Math.min((page + 1) * size, totalElements);
  const safeTotalPages = Math.max(totalPages, 1);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-line bg-surface-muted/50 px-5 py-3 text-xs text-ink-muted">
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          Showing <strong className="font-semibold text-ink">{start}</strong>–
          <strong className="font-semibold text-ink">{end}</strong> of{' '}
          <strong className="font-semibold text-ink">{totalElements}</strong>
        </span>
        {onSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              value={size}
              onChange={(e) => onSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
              className="h-7 rounded-md border border-line bg-white px-2 text-xs font-medium text-ink focus:border-indigo focus:outline-none focus:ring-2 focus:ring-indigo/15"
            >
              {[5, 10, 20, 50].map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 0}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 font-medium text-ink shadow-xs hover:bg-surface-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <span className="px-2.5 font-medium text-ink tabular-nums">
          Page {page + 1} of {safeTotalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page + 1 >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 font-medium text-ink shadow-xs hover:bg-surface-muted disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
