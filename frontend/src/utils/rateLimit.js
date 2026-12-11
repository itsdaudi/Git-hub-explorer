// Pure helpers for rate-limit data. No React, no browser APIs.

/**
 * Turn the backend's rate_limit object into numbers, or null if it isn't usable.
 * The values arrive as strings copied from GitHub's headers, and the object is
 * empty when a request failed before GitHub answered (network error, timeout).
 * reset is a Unix timestamp in SECONDS.
 */
export function parseRateLimit(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const limit = Number.parseInt(raw.limit, 10);
  const remaining = Number.parseInt(raw.remaining, 10);
  const reset = Number.parseInt(raw.reset, 10);

  if (![limit, remaining, reset].every(Number.isFinite)) return null;
  if (limit <= 0 || remaining < 0) return null;
  return { limit, remaining, reset };
}

/** 'empty' at zero, 'low' at 20% or less, otherwise 'ok'. */
export function getRateLevel({ limit, remaining }) {
  if (remaining === 0) return 'empty';
  return remaining / limit <= 0.2 ? 'low' : 'ok';
}

/** Milliseconds until reset -> "now", "less than a minute", "42 min", "1 h 5 min". */
export function formatCountdown(msLeft) {
  if (msLeft <= 0) return 'now';
  const seconds = Math.ceil(msLeft / 1000);
  if (seconds < 60) return 'less than a minute';

  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}