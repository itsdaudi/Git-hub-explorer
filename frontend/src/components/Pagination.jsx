import { ChevronLeft, ChevronRight } from 'lucide-react';

const button =
  'inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

/**
 * Previous / Next controls.
 * @param {number} page          current page (1-based)
 * @param {number} totalPages
 * @param {(n: number) => void} onPageChange
 */
export default function Pagination({ page, totalPages, onPageChange }) {
  // One page needs no controls.
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Repository pages" className="mt-6 flex items-center justify-center gap-4">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        <ChevronLeft size={16} aria-hidden="true" />
        Previous
      </button>

      {/* aria-live: screen readers announce the new page after a click */}
      <span className="text-sm text-slate-600 dark:text-slate-300" aria-live="polite">
        Page {page} of {totalPages}
      </span>

      <button type="button" className={button} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Next
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}