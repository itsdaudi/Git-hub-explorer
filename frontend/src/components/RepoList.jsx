import { useMemo, useRef, useState } from 'react';
import RepoCard from './RepoCard';
import RepoFilters from './RepoFilters';
import Pagination from './Pagination';
import RepoModal from './RepoModal';
import { SORT_OPTIONS, sortRepos, paginate, filterRepos, getLanguages } from '../utils/repos';

const NO_REPOS = []; // one shared empty array, so useMemo's input doesn't change every render
const DEFAULT_FILTERS = { keyword: '', language: '', includeForks: true };

export default function RepoList({ result, isLoading, error }) {
  // Hooks first, before any early return.
  const [sortKey, setSortKey] = useState('updated');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null); // the repo whose modal is open
  const topRef = useRef(null); // used to scroll back up after changing page
  const repos = result?.repos ?? NO_REPOS;

  // The pipeline: all repos -> filter -> sort -> paginate.
  const languages = useMemo(() => getLanguages(repos), [repos]);
  const filtered = useMemo(() => filterRepos(repos, filters), [repos, filters]);
  const sorted = useMemo(() => sortRepos(filtered, sortKey), [filtered, sortKey]);
  const view = useMemo(() => paginate(sorted, page), [sorted, page]);

  const isFiltering =
    filters.keyword.trim() !== '' || filters.language !== '' || !filters.includeForks;

  function handleSortChange(e) {
    setSortKey(e.target.value);
    setPage(1); // a new order makes the old page number meaningless
  }

  function handleFilterChange(patch) {
    setFilters((prev) => ({ ...prev, ...patch })); // keep the other filters, change one
    setPage(1); // a new result set starts at its first page
  }

  function handleClearFilters() {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }

  function handlePageChange(next) {
    setPage(next);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (isLoading) {
    return (
      <div className="space-y-4" role="status" aria-busy="true">
        <span className="sr-only">Loading repositories…</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
        Could not load repositories: {error.message}
      </div>
    );
  }

  if (!result) return null;

  if (repos.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700">
        This user has no public repositories.
      </p>
    );
  }

  // "12 of 80" while filtering, "80" (or "1000+") otherwise.
  const countLabel = isFiltering
    ? `${filtered.length} of ${repos.length}`
    : `${repos.length}${result.truncated ? '+' : ''}`;

  return (
    <section ref={topRef} className="scroll-mt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Repositories ({countLabel})
        </h2>

        <div className="flex items-center gap-2">
          <label htmlFor="repo-sort" className="text-sm text-slate-500 dark:text-slate-400">
            Sort by
          </label>
          <select
            id="repo-sort"
            value={sortKey}
            onChange={handleSortChange}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <RepoFilters
        filters={filters}
        languages={languages}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
        isFiltering={isFiltering}
      />

      {result.truncated && (
        <p className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          This account has more than 1,000 repositories. Only the first 1,000 are shown.
        </p>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500 dark:border-slate-700">
          No repositories match your filters.
        </p>
      ) : (
        <div className="space-y-4">
          {view.items.map((repo) => (
            <RepoCard key={repo.id} repo={repo} onSelect={setSelected} />
          ))}
        </div>
      )}

      <Pagination page={view.page} totalPages={view.totalPages} onPageChange={handlePageChange} />

      {selected && <RepoModal repo={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}