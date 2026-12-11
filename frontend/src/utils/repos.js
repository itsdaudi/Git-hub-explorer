// Sorting logic lives here, away from React, so it can be tested on its own.

// The dropdown is built from this array, so options and logic can't drift apart.
export const SORT_OPTIONS = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'stars', label: 'Most stars' },
  { value: 'forks', label: 'Most forks' },
  { value: 'name', label: 'Name (A–Z)' },
];

// Case-insensitive, so "Alpha" and "beta" sort as a human expects.
const byName = (a, b) =>
  (a.name ?? '').localeCompare(b.name ?? '', 'en', { sensitivity: 'base' });

// Turn the ISO date string into a number; missing or invalid dates become 0 (oldest).
const time = (repo) => {
  const t = Date.parse(repo.updated_at);
  return Number.isNaN(t) ? 0 : t;
};

// Each comparator returns negative / zero / positive, which is what Array.sort expects.
// b - a means "bigger first" (descending).
const COMPARATORS = {
  stars: (a, b) => b.stargazers_count - a.stargazers_count,
  forks: (a, b) => b.forks_count - a.forks_count,
  updated: (a, b) => time(b) - time(a),
  name: byName,
};

/**
 * Return a NEW sorted array. The original is never changed, because mutating
 * data that React or TanStack Query hold can cause confusing bugs.
 * Ties are broken by name so the order is the same every time.
 */
export function sortRepos(repos, sortKey) {
  const compare = COMPARATORS[sortKey] ?? COMPARATORS.updated;
  return [...repos].sort((a, b) => compare(a, b) || byName(a, b));
}

export const PAGE_SIZE = 10;

/**
 * Slice one page out of a list.
 * Returns { items, page, totalPages }. The page number is clamped into range,
 * so asking for page 99 of a 3-page list safely gives page 3.
 */
export function paginate(items, page, pageSize = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: current, totalPages };
}

/**
 * Distinct languages in a list, sorted A-Z, ignoring repos with no language.
 * Feeds the language dropdown, so it only ever offers languages that exist.
 */
export function getLanguages(repos) {
  const set = new Set(repos.map((r) => r.language).filter(Boolean));
  return [...set].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
}

/**
 * Apply the three filters. All must match for a repo to stay in the list.
 *   keyword      : case-insensitive match on name, description, or any topic
 *   language     : exact language name, or '' for all
 *   includeForks : false hides repos that are forks
 */
export function filterRepos(repos, { keyword = '', language = '', includeForks = true } = {}) {
  const q = keyword.trim().toLowerCase();

  return repos.filter((repo) => {
    if (!includeForks && repo.fork) return false;
    if (language && repo.language !== language) return false;

    if (q) {
      // Join the searchable fields into one lowercase string and look for q in it.
      const haystack = [repo.name, repo.description, ...(repo.topics ?? [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}