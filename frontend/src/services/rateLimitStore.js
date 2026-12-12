import { parseRateLimit } from '../utils/rateLimit';

let current = null; // latest snapshot, or null before the first response
const listeners = new Set(); // functions to call when the snapshot changes

export function getRateLimit() {
  return current;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener); // React calls this to unsubscribe
}

/** Called by api.js with the rate_limit object of every backend response. */
export function updateRateLimit(raw) {
  const next = parseRateLimit(raw);
  if (!next) return; // empty or invalid: keep what we have

  if (current) {
    // Within one reset window the remaining count only goes DOWN. A response
    // that arrives late with a higher number is stale, so ignore it.
    if (current.reset === next.reset && next.remaining > current.remaining) return;
    // Nothing changed: skip the update so components don't re-render for nothing.
    if (
      current.limit === next.limit &&
      current.remaining === next.remaining &&
      current.reset === next.reset
    ) {
      return;
    }
  }

  current = next; // a NEW object, which is how React notices the change
  listeners.forEach((listener) => listener());
}

/**
 * Replace the snapshot unconditionally. Used when the token in use changes: a
 * different token means a different quota, so the "remaining only goes down"
 * rule in updateRateLimit must not apply.
 */
export function setRateLimit(raw) {
  const next = parseRateLimit(raw);
  if (!next) return;
  current = next;
  listeners.forEach((listener) => listener());
}