import { useId, useState } from 'react';
import { Search, X } from 'lucide-react';
import { isValidUsername } from '../utils/history';
import useUserSuggestions from '../hooks/useUserSuggestions';

/**
 * @param {(username: string) => void} onSearch  called with a valid, trimmed username
 * @param {boolean} isLoading                    disables the button while fetching
 * @param {string[]} recent                      recent usernames, newest first
 * @param {() => void} onClearRecent             empties the recent list
 */
export default function SearchBar({ onSearch, isLoading, recent = [], onClearRecent }) {
  const [value, setValue] = useState(''); // what the user has typed so far
  const [problem, setProblem] = useState(''); // inline validation message
  const [open, setOpen] = useState(false); // is the suggestion list allowed to show?
  const [active, setActive] = useState(-1); // highlighted option; -1 = none

  const listId = useId();
  const optionId = (i) => `${listId}-option-${i}`;

  const { suggestions } = useUserSuggestions(value, open);
  const showList = open && suggestions.length > 0;
  // If the list shrank while an option was highlighted, drop the highlight.
  const activeIndex = active < suggestions.length ? active : -1;

  function closeList() {
    setOpen(false);
    setActive(-1);
  }

  // Shared by the form, the recent chips and the suggestions.
  function search(name) {
    const trimmed = name.trim();
    if (!trimmed) return; // empty input guard: no request is sent

    if (!isValidUsername(trimmed)) {
      setProblem('Usernames use letters, numbers and single hyphens (up to 39 characters).');
      return;
    }
    setProblem('');
    setValue(trimmed);
    closeList();
    onSearch(trimmed);
  }

  function handleSubmit(e) {
    e.preventDefault(); // stop the browser from reloading the page
    search(value);
  }

  function handleKeyDown(e) {
    const count = suggestions.length;

    if (e.key === 'ArrowDown' && count > 0) {
      e.preventDefault(); // keep the cursor from jumping to the end of the text
      setOpen(true);
      setActive((i) => (i + 1) % count);
    } else if (e.key === 'ArrowUp' && count > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? count - 1 : i - 1));
    } else if (e.key === 'Enter' && showList && activeIndex >= 0) {
      e.preventDefault(); // pick the highlighted suggestion instead of submitting the text
      search(suggestions[activeIndex].login);
    } else if (e.key === 'Escape') {
      closeList();
    }
  }

  return (
    <div className="w-full max-w-xl">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            role="combobox"
            autoComplete="off"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setOpen(true);
              setActive(-1);
              if (problem) setProblem(''); // clear the message once they start fixing it
            }}
            onKeyDown={handleKeyDown}
            onBlur={closeList}
            placeholder="Enter a GitHub username (e.g. octocat)"
            aria-label="GitHub username"
            aria-invalid={problem ? 'true' : 'false'}
            aria-describedby={problem ? 'search-problem' : undefined}
            aria-autocomplete="list"
            aria-expanded={showList}
            aria-controls={listId}
            aria-activedescendant={showList && activeIndex >= 0 ? optionId(activeIndex) : undefined}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3
                       text-slate-900 placeholder-slate-400
                       focus:outline-none focus:ring-2 focus:ring-indigo-500
                       dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />

          {showList && (
            <ul
              id={listId}
              role="listbox"
              aria-label="Username suggestions"
              className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-slate-200
                         bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
            >
              {suggestions.map((user, i) => (
                <li
                  key={user.login}
                  id={optionId(i)}
                  role="option"
                  aria-selected={i === activeIndex}
                  // mousedown fires BEFORE the input's blur; preventing its default
                  // keeps the input focused so the click below still lands.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => search(user.login)}
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2 text-slate-800
                              dark:text-slate-100 ${
                                i === activeIndex
                                  ? 'bg-indigo-50 dark:bg-slate-800'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                >
                  <img
                    src={user.avatar_url}
                    alt=""
                    width={24}
                    height={24}
                    loading="lazy"
                    className="h-6 w-6 rounded-full"
                  />
                  <span className="truncate">{user.login}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Screen readers announce this when the list appears or changes. */}
          <p className="sr-only" aria-live="polite">
            {showList ? `${suggestions.length} suggestions available` : ''}
          </p>
        </div>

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