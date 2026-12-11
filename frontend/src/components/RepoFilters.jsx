import { Search } from 'lucide-react';

const field =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

/**
 * Keyword box, language dropdown, and fork toggle.
 * @param {{keyword: string, language: string, includeForks: boolean}} filters
 * @param {string[]} languages           languages that exist in this user's repos
 * @param {(patch: object) => void} onChange   called with only the field that changed
 * @param {() => void} onClear
 * @param {boolean} isFiltering          true when any filter is active
 */
export default function RepoFilters({ filters, languages, onChange, onClear, isFiltering }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="relative min-w-[12rem] flex-1">
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={filters.keyword}
          onChange={(e) => onChange({ keyword: e.target.value })}
          placeholder="Filter by name, description, or topic"
          aria-label="Filter repositories by keyword"
          className={`${field} w-full pl-9`}
        />
      </div>

      <select
        value={filters.language}
        onChange={(e) => onChange({ language: e.target.value })}
        aria-label="Filter by language"
        className={field}
      >
        <option value="">All languages</option>
        {languages.map((lang) => (
          <option key={lang} value={lang}>{lang}</option>
        ))}
      </select>

      <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
        <input
          type="checkbox"
          checked={filters.includeForks}
          onChange={(e) => onChange({ includeForks: e.target.checked })}
          className="h-4 w-4 accent-indigo-600"
        />
        Include forks
      </label>

      {isFiltering && (
        <button
          type="button"
          onClick={onClear}
          className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}