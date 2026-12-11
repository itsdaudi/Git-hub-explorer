// Pure helpers for the recent-searches list. No React, no browser APIs,
// so they can be tested in Node.

export const HISTORY_KEY = 'github-explorer:recent-searches';
export const MAX_HISTORY = 8;

// Same rules as the backend: 1-39 chars, alphanumeric, single hyphens inside.
const USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

export function isValidUsername(name) {
  return typeof name === 'string' && USERNAME_RE.test(name);
}

/**
 * Put `username` at the front of the list. A repeat search moves to the front
 * instead of appearing twice (case-insensitive: GitHub usernames are).
 * Returns a NEW array; the list is capped at `max` entries.
 */
export function addToHistory(list, username, max = MAX_HISTORY) {
  const name = String(username ?? '').trim();
  if (!isValidUsername(name)) return list;

  const rest = list.filter((n) => n.toLowerCase() !== name.toLowerCase());
  return [name, ...rest].slice(0, max);
}

/**
 * Turn the raw string from localStorage back into a safe list.
 * localStorage is editable by anyone using the browser, so we never trust it:
 * bad JSON, a non-array, or non-username entries all get dropped.
 */
export function parseHistory(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidUsername).slice(0, MAX_HISTORY);
  } catch {
    return []; // null, empty, or corrupted JSON
  }
}