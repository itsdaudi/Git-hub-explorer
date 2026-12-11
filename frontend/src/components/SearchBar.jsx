import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { isValidUsername } from '../utils/history';

/**
 * @param {(username: string) => void} onSearch  called with a valid, trimmed username
 * @param {boolean} isLoading                    disables the button while fetching
 * @param {string[]} recent                      recent usernames, newest first
 * @param {() => void} onClearRecent             empties the recent list
 */
export default function SearchBar({ onSearch, isLoading, recent = [], onClearRecent }) {
  const [value, setValue] = useState(''); // what the user has typed so far
  const [problem, setProblem] = useState(''); // inline validation message

  // Shared by the form and the recent-search chips.
  function search(name) {
    const trimmed = name.trim();
    if (!trimmed) return; // empty input guard: no request is sent

    if (!isValidUsername(trimmed)) {
      setProblem('Usernames use letters, numbers and single hyphens (up to 39 characters).');
      return;
    }
    setProblem('');
    setValue(trimmed);
    onSearch(trimmed);
  }

  function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    search(value);
  }

  return (
    <div className="w-full max-w-xl">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (problem) setProblem(''); // clear the message once they start fixing it
          }}
          placeholder="Enter a GitHub username (e.g. octocat)"
          aria-label="GitHub username"
          aria-invalid={problem ? 'true' : 'false'}
          aria-describedby={problem ? 'search-problem' : undefined}
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3
                     text-slate-900 placeholder-slate-400
                     focus:outline-none focus:ring-2 focus:ring-indigo-500
                     dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3
                     font-medium text-white transition hover:bg-indigo-500
                     disabled:opacity-50"
        >
          <Search size={18} aria-hidden="true" />
          {isLoading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {problem && (
        <p id="search-problem" role="alert" className="mt-2 text-sm text-red-600">
          {problem}
        </p>
      )}

      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-500 dark:text-slate-400">Recent:</span>
          {recent.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => search(name)}
              disabled={isLoading}
              className="rounded-full border border-slate-300 bg-white px-3 py-1 text-sm
                         text-slate-700 transition hover:bg-slate-100 disabled:opacity-50
                         dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200
                         dark:hover:bg-slate-800"
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            onClick={onClearRecent}
            className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700
                       dark:text-slate-400 dark:hover:text-slate-200"
          >
            <X size={14} aria-hidden="true" />
            Clear
          </button>
        </div>
      )}
    </div>
  );
}