// Pure helper functions: input in, value out, no React, no side effects.
// Keeping them here means components stay simple and these are easy to test.

/**
 * 25565 -> "25,565". Missing or invalid values become "0"
 * (the spec says counts default to 0).
 */
export function formatNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toLocaleString('en-US') : '0';
}

/**
 * "2011-01-25T18:44:36Z" -> "January 25, 2011".
 * timeZone 'UTC' keeps the date the same for every viewer
 * (otherwise a late-evening UTC time can show as the next day elsewhere).
 * Returns null if the value is missing or not a real date.
 */
export function formatDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Turn a user-supplied website into a safe link, or null if there isn't one.
 *  ""                 -> null   (GitHub often sends an empty string, not null)
 *  "example.com"      -> "https://example.com/"
 *  "http://a.dev"     -> "http://a.dev/"
 *  "javascript:..."   -> null   (this field is typed by users; never trust it)
 *
 * We only allow http and https. Without this check, a profile could contain
 * a javascript: link that runs code when someone clicks it.
 */
export function normalizeUrl(value) {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return null;

  // If there's no protocol at all, assume https.
  const hasProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  const candidate = hasProtocol ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null; // not a valid URL at all
  }
}

/**
 * "2026-12-08T10:00:00Z" -> "3 days ago". Returns null if missing or invalid.
 * Intl.RelativeTimeFormat is built into the browser and handles the wording.
 */
export function formatRelativeTime(iso) {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;

  const seconds = (then - Date.now()) / 1000; // negative = in the past
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return rtf.format(Math.trunc(seconds / size), unit);
    }
  }
  return 'just now';
}