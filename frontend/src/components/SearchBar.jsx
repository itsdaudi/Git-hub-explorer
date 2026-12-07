import { useState } from 'react';
import { Search } from 'lucide-react';

/**
 * @param {(username: string) => void} onSearch  called with the trimmed username
 * @param {boolean} isLoading                    disables the button while fetching
 */
export default function SearchBar({ onSearch, isLoading }) {
  const [value, setValue] = useState(''); // what the user has typed so far

  function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    const trimmed = value.trim();
    if (!trimmed) return; // empty input guard: no request is sent
    onSearch(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-xl gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Enter a GitHub username (e.g. octocat)"
        aria-label="GitHub username"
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
        <Search size={18} />
        {isLoading ? 'Searching…' : 'Search'}
      </button>
    </form>
  );
}